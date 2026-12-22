package com.meotto.api.domain.home.domain.model;

import java.util.List;

public record HomeSummary(
	int newLetterCount,
	int month,
	int stampCount,
	List<HomeShelfItem> shelves) {
}
