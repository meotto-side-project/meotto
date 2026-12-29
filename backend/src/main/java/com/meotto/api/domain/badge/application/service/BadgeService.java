package com.meotto.api.domain.badge.application.service;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.attendance.domain.repository.AttendanceRepository;
import com.meotto.api.domain.badge.domain.model.BadgeItem;
import com.meotto.api.domain.badge.domain.model.enums.BadgeType;
import com.meotto.api.domain.badge.domain.model.enums.MetricType;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class BadgeService {

	private final FriendshipRepository friendshipRepository;
	private final StampRepository stampRepository;
	private final AttendanceRepository attendanceRepository;

	@Transactional(readOnly = true)
	public List<BadgeItem> getMyBadges() {
		Long memberId = SecurityUtil.getCurrentUserId();
		Map<MetricType, Long> metricValues = aggregateMetrics(memberId);

		return List.of(BadgeType.values())
			.stream()
			.map(badgeType -> new BadgeItem(
				badgeType, metricValues.get(badgeType.getMetricType()) >= badgeType.getThreshold()))
			.toList();
	}

	private Map<MetricType, Long> aggregateMetrics(Long memberId) {
		long friendCount = friendshipRepository.countByMemberIdAndDeletedAtIsNull(memberId);
		long sentCount = stampRepository.countBySenderIdAndDeletedAtIsNull(memberId);
		long receivedCount = stampRepository.countByReceiverIdAndDeletedAtIsNull(memberId);
		long attendanceCount = attendanceRepository.countByMemberIdAndDeletedAtIsNull(memberId);

		Map<MetricType, Long> metricValues = new EnumMap<>(MetricType.class);
		metricValues.put(MetricType.FRIEND_COUNT, friendCount);
		metricValues.put(MetricType.STAMP_SENT_COUNT, sentCount);
		metricValues.put(MetricType.STAMP_RECEIVED_COUNT, receivedCount);
		metricValues.put(MetricType.STAMP_EXCHANGE_COUNT, sentCount + receivedCount);
		metricValues.put(MetricType.ATTENDANCE_COUNT, attendanceCount);
		return metricValues;
	}
}
