package com.meotto.api.domain.auth.infrastructure.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.config.NaverOAuthProperties;
import com.meotto.api.global.exception.BusinessException;

import reactor.core.publisher.Mono;

class NaverOAuthClientTest {

	private static NaverOAuthProperties properties() {
		NaverOAuthProperties properties = new NaverOAuthProperties();
		properties.setClientId("naver-client-id");
		properties.setClientSecret("naver-client-secret");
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
		NaverOAuthClient naverOAuthClient = new NaverOAuthClient(WebClient.create(), properties());

		String url = naverOAuthClient.buildAuthorizeUrl("https://api.meotto.io.kr/api/auth/naver/callback",
			"state-456");

		assertThat(url).startsWith("https://nid.naver.com/oauth2.0/authorize");
		assertThat(url).contains("response_type=code");
		assertThat(url).contains("client_id=naver-client-id");
		assertThat(url).contains("redirect_uri=https://api.meotto.io.kr/api/auth/naver/callback");
		assertThat(url).contains("state=state-456");
	}

	@Test
	void exchangeCodeForAccessToken_성공하면_access_token을_반환한다() {
		WebClient webClient = webClientRespondingWith(HttpStatus.OK, "{\"access_token\":\"naver-access-token\"}");
		NaverOAuthClient naverOAuthClient = new NaverOAuthClient(webClient, properties());

		String accessToken = naverOAuthClient.exchangeCodeForAccessToken("auth-code", "state-456");

		assertThat(accessToken).isEqualTo("naver-access-token");
	}

	@Test
	void exchangeCodeForAccessToken_provider가_오류_상태를_응답하면_예외() {
		WebClient webClient = webClientRespondingWith(HttpStatus.BAD_REQUEST,
			"{\"error\":\"invalid_grant\"}");
		NaverOAuthClient naverOAuthClient = new NaverOAuthClient(webClient, properties());

		assertThatThrownBy(() -> naverOAuthClient.exchangeCodeForAccessToken("auth-code", "state-456"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED));
	}

	@Test
	void exchangeCodeForAccessToken_응답에_access_token이_없으면_예외() {
		WebClient webClient = webClientRespondingWith(HttpStatus.OK, "{\"error\":\"invalid_grant\"}");
		NaverOAuthClient naverOAuthClient = new NaverOAuthClient(webClient, properties());

		assertThatThrownBy(() -> naverOAuthClient.exchangeCodeForAccessToken("auth-code", "state-456"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED));
	}
}
