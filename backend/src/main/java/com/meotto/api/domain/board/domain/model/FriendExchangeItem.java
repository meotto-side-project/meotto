package com.meotto.api.domain.board.domain.model;

public record FriendExchangeItem(
	Long friendId,
	String nickname,
	String profileImageUrl,
	long exchangeCount) {
}
