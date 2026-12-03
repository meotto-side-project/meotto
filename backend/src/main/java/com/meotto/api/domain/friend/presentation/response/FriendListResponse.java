package com.meotto.api.domain.friend.presentation.response;

import com.meotto.api.domain.friend.domain.model.FriendListItem;

public record FriendListResponse(
	Long id,
	String nickname,
	String handle,
	String profileImageUrl) {

	public static FriendListResponse from(FriendListItem item) {
		return new FriendListResponse(
			item.id(),
			item.nickname(),
			item.handle(),
			item.profileImageUrl());
	}
}
