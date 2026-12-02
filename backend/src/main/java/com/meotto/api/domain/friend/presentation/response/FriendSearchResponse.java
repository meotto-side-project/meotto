package com.meotto.api.domain.friend.presentation.response;

import com.meotto.api.domain.friend.domain.model.FriendSearchResult;

public record FriendSearchResponse(
	Long id,
	String nickname,
	String handle,
	String profileImageUrl,
	boolean isFriend) {

	public static FriendSearchResponse from(FriendSearchResult result) {
		return new FriendSearchResponse(
			result.id(),
			result.nickname(),
			result.handle(),
			result.profileImageUrl(),
			result.isFriend());
	}
}
