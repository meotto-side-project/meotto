import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const HARNESS_PATHS = [".claude", "CLAUDE.md", "AGENTS.md"];
const FOLLOW_UP_DAYS = 14;
const EVAL_CANDIDATE_CHURN = 0.3;
const BOT_SUFFIX = "[bot]";
const FIX_LABEL = "🐞 fix";
const REVERT_TITLE = /^(\[Revert\]|Revert\b)/i;
const FAILED_CONCLUSIONS = new Set(["failure", "timed_out", "startup_failure"]);

const args = parseArgs(process.argv.slice(2));
const days = Number(args.days ?? 28);
if (!Number.isInteger(days) || days <= 0) {
	process.stderr.write(`--days는 양의 정수여야 한다: ${args.days}\n`);
	process.exit(1);
}
const repo = args.repo ?? process.env.GITHUB_REPOSITORY ?? ghJson(["repo", "view", "--json", "nameWithOwner"]).nameWithOwner;
const until = new Date();
const since = new Date(until.getTime() - days * 86400000);

function parseArgs(argv) {
	const result = {};
	for (let i = 0; i < argv.length; i += 1) {
		if (argv[i].startsWith("--")) {
			result[argv[i].slice(2)] = argv[i + 1];
			i += 1;
		}
	}
	return result;
}

function gh(ghArgs) {
	return execFileSync("gh", ghArgs, { encoding: "utf-8", maxBuffer: 1024 * 1024 * 50 });
}

function ghJson(ghArgs) {
	return JSON.parse(gh(ghArgs));
}

function api(path) {
	return JSON.parse(gh(["api", "--paginate", "--slurp", path])).flat();
}

function isHuman(login, author) {
	return Boolean(login) && login !== author && !login.endsWith(BOT_SUFFIX);
}

function featureIds(pr) {
	return [...new Set(pr.title.match(/F-\d+/g) ?? [])];
}

function link(pr) {
	return `[#${pr.number} ${pr.title}](https://github.com/${repo}/pull/${pr.number})`;
}

function listMergedPrs() {
	const query = `merged:${since.toISOString().slice(0, 10)}..${until.toISOString().slice(0, 10)}`;
	const prs = ghJson([
		"pr", "list", "--repo", repo, "--state", "merged", "--search", query, "--limit", "500",
		"--json", "number,title,body,author,headRefName,mergedAt,additions,deletions,labels,files",
	]);
	return prs.sort((a, b) => a.mergedAt.localeCompare(b.mergedAt));
}

function reviewFindings(pr) {
	const author = pr.author.login;
	const comments = api(`repos/${repo}/pulls/${pr.number}/comments`)
		.filter((comment) => isHuman(comment.user?.login, author)).length;
	const reviews = api(`repos/${repo}/pulls/${pr.number}/reviews`)
		.filter((review) => isHuman(review.user?.login, author) && review.submitted_at);
	const total = pr.additions + pr.deletions;
	const reasons = comments > 0 ? [`리뷰 코멘트 ${comments}개`] : [];
	if (reviews.length === 0 || total === 0) return reasons;
	const firstReview = reviews.map((review) => review.submitted_at).sort()[0];
	const commits = api(`repos/${repo}/pulls/${pr.number}/commits`)
		.filter((commit) => commit.parents.length === 1 && commit.commit.committer.date > firstReview);
	let changed = 0;
	for (const commit of commits) {
		const detail = JSON.parse(gh(["api", `repos/${repo}/commits/${commit.sha}`]));
		changed += detail.stats.additions + detail.stats.deletions;
	}
	const churn = Math.min(1, changed / total);
	if (churn >= EVAL_CANDIDATE_CHURN) reasons.push(`리뷰 후 수정 ${Math.round(churn * 100)}%`);
	return reasons;
}

function failedRuns(pr) {
	const shas = new Set(api(`repos/${repo}/pulls/${pr.number}/commits`).map((commit) => commit.sha));
	return api(`repos/${repo}/actions/runs?event=pull_request&branch=${encodeURIComponent(pr.headRefName)}&per_page=100`)
		.flatMap((page) => page.workflow_runs ?? page)
		.filter((run) => FAILED_CONCLUSIONS.has(run.conclusion))
		.filter((run) => shas.has(run.head_sha));
}

function isFix(pr) {
	return /^\[Fix\]/i.test(pr.title) || pr.labels.some((label) => label.name === FIX_LABEL);
}

function followUps(prs) {
	const pairs = [];
	for (const fix of prs.filter(isFix)) {
		const fixIds = featureIds(fix);
		const fixedAt = new Date(fix.mergedAt).getTime();
		for (const original of prs) {
			const mergedAt = new Date(original.mergedAt).getTime();
			if (original.number === fix.number || mergedAt >= fixedAt) continue;
			if (fixedAt - mergedAt > FOLLOW_UP_DAYS * 86400000) continue;
			if (featureIds(original).some((id) => fixIds.includes(id))) pairs.push({ original, fix });
		}
	}
	return pairs;
}

function harnessChanges(prs) {
	return prs.flatMap((pr) => {
		const files = (pr.files ?? []).filter((file) => HARNESS_PATHS.some((path) => file.path === path || file.path.startsWith(`${path}/`)));
		if (files.length === 0) return [];
		return [{ pr, lines: files.reduce((sum, file) => sum + file.additions + file.deletions, 0) }];
	});
}

function section(lines, title, description, items) {
	lines.push("", `## ${title}`, "", description, "");
	if (items.length === 0) lines.push("없음");
	else lines.push(...items);
}

function render(prs) {
	const evalCandidates = prs.map((pr) => ({ pr, reasons: reviewFindings(pr) })).filter((item) => item.reasons.length > 0);
	const ciFailures = prs.map((pr) => ({ pr, runs: failedRuns(pr) })).filter((item) => item.runs.length > 0);
	const fixes = followUps(prs);
	const reverts = prs.filter((pr) => REVERT_TITLE.test(pr.title));
	const changes = harnessChanges(prs);
	const lines = [];
	lines.push(`# 하네스 주간 점검 (${since.toISOString().slice(0, 10)} ~ ${until.toISOString().slice(0, 10)})`, "");
	lines.push(`머지된 PR ${prs.length}개 중 사람이 열어 볼 PR만 모았다. 목적은 실제 실패를 찾아 스킬 eval 케이스로 옮기는 것이다 (docs/metrics/sdd-pilot.md).`);
	section(lines, "eval 후보", "리뷰에서 고친 일이 있는 PR. AI가 규칙을 어긴 지적이면 해당 스킬의 `evals/` 케이스로 옮긴다.",
		evalCandidates.map(({ pr, reasons }) => `- ${link(pr)}: ${reasons.join(", ")}`));
	section(lines, "CI 실패", "검증 단계(`/verify-feature`, 로컬 명령)가 놓친 실패인지 본다.",
		ciFailures.map(({ pr, runs }) => `- ${link(pr)}: ${[...new Set(runs.map((run) => run.name))].join(", ")} ([실행](${runs[0].html_url}))`));
	section(lines, "후속 Fix", `머지 후 ${FOLLOW_UP_DAYS}일 안에 같은 F-ID로 Fix PR이 나온 경우. AC 누락이나 테스트 빈틈인지 본다.`,
		fixes.map(({ original, fix }) => `- ${link(original)} → ${link(fix)}`));
	section(lines, "Revert", "머지 후 되돌린 PR.", reverts.map((pr) => `- ${link(pr)}`));
	section(lines, "하네스 변경", "규칙·스킬을 바꾼 PR. 스킬 eval 기록과 대조할 때 쓴다.",
		changes.map(({ pr, lines: count }) => `- ${pr.mergedAt.slice(0, 10)} ${link(pr)} (${count}줄)`));
	return lines.join("\n");
}

const report = render(listMergedPrs());

if (args.out) writeFileSync(args.out, `${report}\n`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`, { flag: "a" });
process.stdout.write(`${report}\n`);
