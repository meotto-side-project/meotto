package com.meotto.api.domain.friend.domain.model;

public record FriendSearchResult(
	Long id,
	String nickname,
	String handle,
	String profileImageUrl,
	boolean isFriend) {
}
