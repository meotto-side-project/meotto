package com.meotto.api.domain.badge.domain.model;

import com.meotto.api.domain.badge.domain.model.enums.BadgeType;

public record BadgeItem(
	BadgeType badgeType,
	boolean acquired) {
}
