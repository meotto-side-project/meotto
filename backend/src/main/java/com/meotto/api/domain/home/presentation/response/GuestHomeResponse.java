package com.meotto.api.domain.home.presentation.response;

import java.util.List;

import com.meotto.api.domain.home.domain.model.GuestHomeSummary;

public record GuestHomeResponse(
	String receiverNickname,
	int month,
	int stampCount,
	List<HomeShelfResponse> shelves) {

	public static GuestHomeResponse from(GuestHomeSummary summary) {
		return new GuestHomeResponse(
			summary.receiverNickname(),
			summary.month(),
			summary.stampCount(),
			summary.shelves().stream().map(HomeShelfResponse::from).toList());
	}
}
