package com.meotto.api.domain.friend.presentation.response;

import com.meotto.api.domain.friend.domain.model.FriendProfile;

public record FriendProfileResponse(
	Long id,
	String nickname,
	String handle,
	String profileImageUrl,
	boolean isFriend) {

	public static FriendProfileResponse from(FriendProfile profile) {
		return new FriendProfileResponse(
			profile.id(),
			profile.nickname(),
			profile.handle(),
			profile.profileImageUrl(),
			profile.isFriend());
	}
}
