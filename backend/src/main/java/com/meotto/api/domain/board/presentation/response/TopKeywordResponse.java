package com.meotto.api.domain.board.presentation.response;

import com.meotto.api.domain.board.domain.model.TopKeywordItem;

public record TopKeywordResponse(
	String keyword,
	long count) {

	public static TopKeywordResponse from(TopKeywordItem item) {
		return new TopKeywordResponse(item.keyword(), item.count());
	}
}
