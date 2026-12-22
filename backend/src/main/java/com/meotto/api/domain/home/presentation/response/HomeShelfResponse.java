package com.meotto.api.domain.home.presentation.response;

import java.time.LocalDateTime;

import com.meotto.api.domain.home.domain.model.HomeShelfItem;

public record HomeShelfResponse(
	Long id,
	String displayName,
	boolean read,
	LocalDateTime createdAt) {

	public static HomeShelfResponse from(HomeShelfItem item) {
		return new HomeShelfResponse(item.id(), item.displayName(), item.read(), item.createdAt());
	}
}
