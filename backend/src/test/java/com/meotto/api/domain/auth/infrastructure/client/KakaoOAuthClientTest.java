package com.meotto.api.domain.auth.infrastructure.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.config.KakaoOAuthProperties;
import com.meotto.api.global.exception.BusinessException;

import reactor.core.publisher.Mono;

class KakaoOAuthClientTest {

	private static KakaoOAuthProperties properties() {
		KakaoOAuthProperties properties = new KakaoOAuthProperties();
		properties.setClientId("kakao-rest-api-key");
		properties.setClientSecret("kakao-client-secret");
		return properties;
	}

	private static WebClient webClientRespondingWith(HttpStatus status, String body) {
		return WebClient.builder()
			.exchangeFunction(request -> Mono.just(ClientResponse.create(status)
				.header("Content-Type", "application/json")
				.body(body)
				.build()))
			.build();
	}

	@Test
	void buildAuthorizeUrl_client_id와_redirect_uri와_state를_포함한다() {
		KakaoOAuthClient kakaoOAuthClient = new KakaoOAuthClient(WebClient.create(), properties());

		String url = kakaoOAuthClient.buildAuthorizeUrl("https://api.meotto.io.kr/api/auth/kakao/callback",
			"state-123");

		assertThat(url).startsWith("https://kauth.kakao.com/oauth/authorize");
		assertThat(url).contains("client_id=kakao-rest-api-key");
		assertThat(url).contains("redirect_uri=https://api.meotto.io.kr/api/auth/kakao/callback");
		assertThat(url).contains("response_type=code");
		assertThat(url).contains("state=state-123");
	}

	@Test
	void exchangeCodeForAccessToken_성공하면_access_token을_반환한다() {
		WebClient webClient = webClientRespondingWith(HttpStatus.OK, "{\"access_token\":\"kakao-access-token\"}");
		KakaoOAuthClient kakaoOAuthClient = new KakaoOAuthClient(webClient, properties());

		String accessToken = kakaoOAuthClient.exchangeCodeForAccessToken("auth-code",
			"https://api.meotto.io.kr/api/auth/kakao/callback");

		assertThat(accessToken).isEqualTo("kakao-access-token");
	}

	@Test
	void exchangeCodeForAccessToken_provider가_오류_상태를_응답하면_예외() {
		WebClient webClient = webClientRespondingWith(HttpStatus.BAD_REQUEST,
			"{\"error\":\"invalid_grant\"}");
		KakaoOAuthClient kakaoOAuthClient = new KakaoOAuthClient(webClient, properties());

		assertThatThrownBy(() -> kakaoOAuthClient.exchangeCodeForAccessToken("auth-code",
			"https://api.meotto.io.kr/api/auth/kakao/callback"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED));
	}

	@Test
	void exchangeCodeForAccessToken_응답에_access_token이_없으면_예외() {
		WebClient webClient = webClientRespondingWith(HttpStatus.OK, "{\"error\":\"invalid_grant\"}");
		KakaoOAuthClient kakaoOAuthClient = new KakaoOAuthClient(webClient, properties());

		assertThatThrownBy(() -> kakaoOAuthClient.exchangeCodeForAccessToken("auth-code",
			"https://api.meotto.io.kr/api/auth/kakao/callback"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED));
	}
}
