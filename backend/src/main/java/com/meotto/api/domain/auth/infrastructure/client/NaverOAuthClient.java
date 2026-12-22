package com.meotto.api.domain.auth.infrastructure.client;

import java.util.Map;

import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.config.NaverOAuthProperties;
import com.meotto.api.global.exception.BusinessException;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class NaverOAuthClient {

	private static final String AUTHORIZE_URL = "https://nid.naver.com/oauth2.0/authorize";

	private final WebClient naverAuthWebClient;
	private final NaverOAuthProperties naverOAuthProperties;

	public String buildAuthorizeUrl(String redirectUri, String state) {
		return UriComponentsBuilder.fromUriString(AUTHORIZE_URL)
			.queryParam("response_type", "code")
			.queryParam("client_id", naverOAuthProperties.getClientId())
			.queryParam("redirect_uri", redirectUri)
			.queryParam("state", state)
			.build()
			.toUriString();
	}

	@SuppressWarnings("unchecked")
	public String exchangeCodeForAccessToken(String code, String state) {
		Map<String, Object> body;
		try {
			body = naverAuthWebClient.get()
				.uri(uriBuilder -> uriBuilder.path("/oauth2.0/token")
					.queryParam("grant_type", "authorization_code")
					.queryParam("client_id", naverOAuthProperties.getClientId())
					.queryParam("client_secret", naverOAuthProperties.getClientSecret())
					.queryParam("code", code)
					.queryParam("state", state)
					.build())
				.retrieve()
				.bodyToMono(Map.class)
				.block();
		} catch (WebClientResponseException e) {
			throw new BusinessException(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED, "naver");
		}

		Object accessToken = body == null ? null : body.get("access_token");
		if (accessToken == null) {
			throw new BusinessException(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED, "naver");
		}
		return accessToken.toString();
	}
}
