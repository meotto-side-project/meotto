package com.meotto.api.domain.badge.domain.model.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum BadgeType {
	KETCHUP(MetricType.FRIEND_COUNT, 1),
	PASTA(MetricType.STAMP_SENT_COUNT, 10),
	SALAD(MetricType.STAMP_RECEIVED_COUNT, 10),
	PIZZA(MetricType.STAMP_EXCHANGE_COUNT, 20),
	HAMBURGER(MetricType.ATTENDANCE_COUNT, 7),
	JUICE(MetricType.FRIEND_COUNT, 5);

	private final MetricType metricType;
	private final int threshold;
}
