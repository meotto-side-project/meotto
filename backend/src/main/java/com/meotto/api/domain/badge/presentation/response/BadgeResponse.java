package com.meotto.api.domain.badge.presentation.response;

import com.meotto.api.domain.badge.domain.model.BadgeItem;
import com.meotto.api.domain.badge.domain.model.enums.BadgeType;

public record BadgeResponse(
	BadgeType badgeType,
	boolean acquired) {

	public static BadgeResponse from(BadgeItem item) {
		return new BadgeResponse(item.badgeType(), item.acquired());
	}
}
