package com.meotto.api.domain.auth.infrastructure.client;

import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.dto.NaverProfileResponse;
import com.meotto.api.domain.auth.infrastructure.dto.NaverUserInfo;
import com.meotto.api.global.exception.BusinessException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class NaverApiClient {

	private final WebClient naverApiWebClient;

	public NaverUserInfo getUserInfo(String accessToken) {
		NaverProfileResponse response;
		try {
			response = naverApiWebClient.get()
				.uri("/v1/nid/me")
				.headers(headers -> headers.setBearerAuth(accessToken))
				.retrieve()
				.bodyToMono(NaverProfileResponse.class)
				.block();
		} catch (WebClientResponseException e) {
			throw new BusinessException(AuthErrorCode.INVALID_NAVER_TOKEN);
		}

		if (response == null) {
			throw new BusinessException(AuthErrorCode.INVALID_NAVER_TOKEN);
		}
		return NaverUserInfo.from(response);
	}
}
