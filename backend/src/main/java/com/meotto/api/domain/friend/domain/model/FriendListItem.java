package com.meotto.api.domain.friend.domain.model;

public record FriendListItem(
	Long id,
	String nickname,
	String handle,
	String profileImageUrl) {
}
