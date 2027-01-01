const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { resolveFirebaseFiles } = require("./firebaseFiles");

const APP_ROOT = path.resolve(__dirname, "..");

let tmpDir;
let androidFile;
let iosFile;

beforeAll(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "firebase-files-"));
  androidFile = path.join(tmpDir, "google-services.json");
  iosFile = path.join(tmpDir, "GoogleService-Info.plist");
  fs.writeFileSync(androidFile, "{}");
  fs.writeFileSync(iosFile, "<plist/>");
  fs.mkdirSync(path.join(tmpDir, "folder.json"));
});

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("resolveFirebaseFiles", () => {
  it("EAS가 넣어 준 절대 경로의 두 파일이 모두 있으면 켠다", () => {
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: androidFile,
        GOOGLE_SERVICE_INFO_PLIST: iosFile,
      }),
    ).toEqual({ enabled: true, androidFile, iosFile });
  });

  it("상대 경로는 작업 폴더가 아니라 앱 폴더 기준으로 찾는다", () => {
    const relativeAndroid = path.relative(APP_ROOT, androidFile);
    const relativeIos = path.relative(APP_ROOT, iosFile);
    const cwd = process.cwd();
    process.chdir(tmpDir);
    try {
      expect(
        resolveFirebaseFiles({
          GOOGLE_SERVICES_JSON: relativeAndroid,
          GOOGLE_SERVICE_INFO_PLIST: relativeIos,
        }).enabled,
      ).toBe(true);
    } finally {
      process.chdir(cwd);
    }
  });

  it("값의 앞뒤 공백은 지운다", () => {
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: `  ${androidFile}  `,
        GOOGLE_SERVICE_INFO_PLIST: `\t${iosFile}\n`,
      }),
    ).toEqual({ enabled: true, androidFile, iosFile });
  });

  it.each(["", "   "])("값이 %p면 기본 파일 이름을 쓴다", (value) => {
    const result = resolveFirebaseFiles({
      GOOGLE_SERVICES_JSON: value,
      GOOGLE_SERVICE_INFO_PLIST: value,
    });
    expect(result.androidFile).toBe("./google-services.json");
    expect(result.iosFile).toBe("./GoogleService-Info.plist");
  });

  it("환경 변수가 없으면 기본 파일 이름을 쓴다", () => {
    const result = resolveFirebaseFiles({});
    expect(result.androidFile).toBe("./google-services.json");
    expect(result.iosFile).toBe("./GoogleService-Info.plist");
  });

  it("파일이 없으면 끈다", () => {
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: path.join(tmpDir, "missing.json"),
        GOOGLE_SERVICE_INFO_PLIST: iosFile,
      }).enabled,
    ).toBe(false);
  });

  it("경로가 디렉터리면 끈다", () => {
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: path.join(tmpDir, "folder.json"),
        GOOGLE_SERVICE_INFO_PLIST: iosFile,
      }).enabled,
    ).toBe(false);
  });

  it("한쪽 파일만 있으면 끈다", () => {
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: androidFile,
        GOOGLE_SERVICE_INFO_PLIST: path.join(tmpDir, "missing.plist"),
      }).enabled,
    ).toBe(false);
    expect(
      resolveFirebaseFiles({
        GOOGLE_SERVICES_JSON: path.join(tmpDir, "missing.json"),
        GOOGLE_SERVICE_INFO_PLIST: iosFile,
      }).enabled,
    ).toBe(false);
  });
});
