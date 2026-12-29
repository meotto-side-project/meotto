package com.meotto.api.domain.board.presentation.response;

import com.meotto.api.domain.board.domain.model.FriendExchangeItem;

public record FriendExchangeResponse(
	Long friendId,
	String nickname,
	String profileImageUrl,
	long exchangeCount) {

	public static FriendExchangeResponse from(FriendExchangeItem item) {
		return new FriendExchangeResponse(
			item.friendId(), item.nickname(), item.profileImageUrl(), item.exchangeCount());
	}
}
