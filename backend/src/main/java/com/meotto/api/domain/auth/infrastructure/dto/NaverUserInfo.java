package com.meotto.api.domain.auth.infrastructure.dto;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.global.exception.BusinessException;

public record NaverUserInfo(String providerId, String nickname, String profileImageUrl) {

	public static NaverUserInfo from(NaverProfileResponse response) {
		NaverProfile profile = response.response();
		if (profile == null || profile.id() == null) {
			throw new BusinessException(AuthErrorCode.INVALID_NAVER_TOKEN);
		}
		return new NaverUserInfo(profile.id(), profile.nickname(), profile.profileImage());
	}
}
