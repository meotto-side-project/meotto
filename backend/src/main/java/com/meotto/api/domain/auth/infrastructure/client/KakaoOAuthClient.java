package com.meotto.api.domain.auth.infrastructure.client;

import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.config.KakaoOAuthProperties;
import com.meotto.api.global.exception.BusinessException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class KakaoOAuthClient {

	private static final String AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";

	private final WebClient kakaoAuthWebClient;
	private final KakaoOAuthProperties kakaoOAuthProperties;

	public String buildAuthorizeUrl(String redirectUri, String state) {
		return UriComponentsBuilder.fromUriString(AUTHORIZE_URL)
			.queryParam("client_id", kakaoOAuthProperties.getClientId())
			.queryParam("redirect_uri", redirectUri)
			.queryParam("response_type", "code")
			.queryParam("state", state)
			.build()
			.toUriString();
	}

	@SuppressWarnings("unchecked")
	public String exchangeCodeForAccessToken(String code, String redirectUri) {
		Map<String, Object> body;
		try {
			body = kakaoAuthWebClient.post()
				.uri("/oauth/token")
				.contentType(MediaType.APPLICATION_FORM_URLENCODED)
				.body(BodyInserters.fromFormData("grant_type", "authorization_code")
					.with("client_id", kakaoOAuthProperties.getClientId())
					.with("client_secret", kakaoOAuthProperties.getClientSecret())
					.with("redirect_uri", redirectUri)
					.with("code", code))
				.retrieve()
				.bodyToMono(Map.class)
				.block();
		} catch (WebClientResponseException e) {
			throw new BusinessException(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED, "kakao");
		}

		Object accessToken = body == null ? null : body.get("access_token");
		if (accessToken == null) {
			throw new BusinessException(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED, "kakao");
		}
		return accessToken.toString();
	}
}
