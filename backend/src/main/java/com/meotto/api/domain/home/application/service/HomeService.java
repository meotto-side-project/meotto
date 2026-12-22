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

import com.meotto.api.domain.home.domain.model.HomeShelfItem;
import com.meotto.api.domain.home.domain.model.HomeSummary;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class HomeService {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

	private final StampRepository stampRepository;
	private final MemberRepository memberRepository;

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
