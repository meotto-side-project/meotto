package com.meotto.api.domain.home.application.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.home.domain.model.GuestHomeSummary;
import com.meotto.api.domain.home.domain.model.HomeShelfItem;
import com.meotto.api.domain.home.domain.model.HomeSummary;
import com.meotto.api.domain.home.domain.model.NewLetterItem;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.sharelink.domain.entity.ShareLinkEntity;
import com.meotto.api.domain.sharelink.domain.repository.ShareLinkRepository;
import com.meotto.api.domain.sharelink.exception.ShareLinkErrorCode;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampKeywordRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class HomeService {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

	private final StampRepository stampRepository;
	private final StampKeywordRepository stampKeywordRepository;
	private final MemberRepository memberRepository;
	private final ShareLinkRepository shareLinkRepository;

	@Transactional(readOnly = true)
	public HomeSummary getHome() {
		Long receiverId = SecurityUtil.getCurrentUserId();

		long newLetterCount = stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(receiverId);

		LocalDate today = LocalDate.now(SEOUL_ZONE);
		LocalDateTime monthStart = today.withDayOfMonth(1).atStartOfDay();
		LocalDateTime nextMonthStart = monthStart.plusMonths(1);

		List<StampEntity> monthlyStamps = stampRepository
			.findAllByReceiverIdAndCreatedAtInRange(receiverId, monthStart, nextMonthStart);

		Map<Long, MemberEntity> memberById = findSenderMembers(monthlyStamps);

		List<HomeShelfItem> shelves = monthlyStamps.stream()
			.map(stamp -> new HomeShelfItem(
				stamp.getId(),
				resolveDisplayName(stamp, memberById),
				stamp.getReadAt() != null,
				stamp.getCreatedAt()))
			.toList();

		return new HomeSummary((int)newLetterCount, today.getMonthValue(), shelves.size(), shelves);
	}

	@Transactional(readOnly = true)
	public GuestHomeSummary getGuestHome(String token) {
		ShareLinkEntity shareLink = shareLinkRepository.findByTokenAndDeletedAtIsNull(token)
			.orElseThrow(() -> new BusinessException(ShareLinkErrorCode.SHARE_LINK_NOT_FOUND));

		MemberEntity receiver = memberRepository.findByIdAndDeletedAtIsNull(shareLink.getMemberId())
			.orElseThrow(() -> new BusinessException(ShareLinkErrorCode.SHARE_LINK_INVALID));

		LocalDate today = LocalDate.now(SEOUL_ZONE);
		LocalDateTime monthStart = today.withDayOfMonth(1).atStartOfDay();
		LocalDateTime nextMonthStart = monthStart.plusMonths(1);

		List<StampEntity> monthlyStamps = stampRepository
			.findAllByReceiverIdAndCreatedAtInRange(receiver.getId(), monthStart, nextMonthStart);

		boolean boardHidden = Boolean.FALSE.equals(receiver.getBoardPublic());
		Map<Long, MemberEntity> memberById = boardHidden ? Map.of() : findSenderMembers(monthlyStamps);

		List<HomeShelfItem> shelves = monthlyStamps.stream()
			.map(stamp -> new HomeShelfItem(
				stamp.getId(),
				boardHidden ? null : resolveDisplayName(stamp, memberById),
				stamp.getReadAt() != null,
				stamp.getCreatedAt()))
			.toList();

		return new GuestHomeSummary(receiver.getNickname(), today.getMonthValue(), shelves.size(), shelves);
	}

	@Transactional(readOnly = true)
	public List<NewLetterItem> listNewLetters() {
		Long receiverId = SecurityUtil.getCurrentUserId();

		List<StampEntity> stamps = stampRepository
			.findAllByReceiverIdAndReadAtIsNullAndDeletedAtIsNullOrderByCreatedAtAsc(receiverId);

		if (stamps.isEmpty()) {
			return List.of();
		}

		Map<Long, MemberEntity> memberById = findSenderMembers(stamps);
		Map<Long, List<String>> keywordsByStampId = findKeywordsByStampId(stamps);

		return stamps.stream()
			.map(stamp -> new NewLetterItem(
				stamp.getId(),
				resolveSenderId(stamp),
				resolveDisplayName(stamp, memberById),
				keywordsByStampId.getOrDefault(stamp.getId(), List.of()),
				stamp.getMessage(),
				stamp.getCreatedAt()))
			.toList();
	}

	public void markLettersRead(List<Long> ids) {
		if (ids == null || ids.isEmpty()) {
			return;
		}

		Long receiverId = SecurityUtil.getCurrentUserId();

		stampRepository.findAllByIdInAndDeletedAtIsNull(ids).stream()
			.filter(stamp -> receiverId.equals(stamp.getReceiverId()))
			.forEach(StampEntity::markAsRead);
	}

	private Map<Long, List<String>> findKeywordsByStampId(List<StampEntity> stamps) {
		List<Long> stampIds = stamps.stream().map(StampEntity::getId).toList();

		return stampKeywordRepository.findAllByStampIdInAndDeletedAtIsNull(stampIds).stream()
			.collect(Collectors.groupingBy(
				StampKeywordEntity::getStampId,
				Collectors.mapping(StampKeywordEntity::getKeyword, Collectors.toList())));
	}

	private Long resolveSenderId(StampEntity stamp) {
		return stamp.getSenderType() == SenderType.GUEST ? null : stamp.getSenderId();
	}

	private Map<Long, MemberEntity> findSenderMembers(List<StampEntity> stamps) {
		List<Long> senderIds = stamps.stream()
			.filter(stamp -> stamp.getSenderType() == SenderType.MEMBER)
			.map(StampEntity::getSenderId)
			.filter(Objects::nonNull)
			.distinct()
			.toList();

		if (senderIds.isEmpty()) {
			return Map.of();
		}

		return memberRepository.findAllByIdInAndDeletedAtIsNull(senderIds)
			.stream()
			.collect(Collectors.toMap(MemberEntity::getId, Function.identity()));
	}

	private String resolveDisplayName(StampEntity stamp, Map<Long, MemberEntity> memberById) {
		if (stamp.getSenderType() == SenderType.GUEST || stamp.getSenderId() == null) {
			return null;
		}

		MemberEntity member = memberById.get(stamp.getSenderId());
		return member == null ? null : member.getNickname();
	}
}
