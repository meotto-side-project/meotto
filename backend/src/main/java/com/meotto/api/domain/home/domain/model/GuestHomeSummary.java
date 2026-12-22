package com.meotto.api.domain.home.domain.model;

import java.util.List;

public record GuestHomeSummary(
	String receiverNickname,
	int month,
	int stampCount,
	List<HomeShelfItem> shelves) {
}
