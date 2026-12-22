package com.meotto.api.domain.home.presentation.response;

import java.util.List;

import com.meotto.api.domain.home.domain.model.HomeSummary;

public record HomeResponse(
	int newLetterCount,
	int month,
	int stampCount,
	List<HomeShelfResponse> shelves) {

	public static HomeResponse from(HomeSummary summary) {
		return new HomeResponse(
			summary.newLetterCount(),
			summary.month(),
			summary.stampCount(),
			summary.shelves().stream().map(HomeShelfResponse::from).toList());
	}
}
