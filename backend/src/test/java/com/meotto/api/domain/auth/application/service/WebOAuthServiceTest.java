package com.meotto.api.domain.auth.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.meotto.api.domain.auth.exception.AuthErrorCode;
import com.meotto.api.domain.auth.infrastructure.client.KakaoOAuthClient;
import com.meotto.api.domain.auth.infrastructure.client.NaverOAuthClient;
import com.meotto.api.domain.auth.infrastructure.config.OAuthProperties;
import com.meotto.api.domain.auth.infrastructure.oauth.OAuthStateStore;
import com.meotto.api.domain.auth.presentation.response.LoginResponse;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.cookie.CookieUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@ExtendWith(MockitoExtension.class)
class WebOAuthServiceTest {

	private WebOAuthService webOAuthService;

	@Mock
	private OAuthStateStore oAuthStateStore;
	@Mock
	private KakaoOAuthClient kakaoOAuthClient;
	@Mock
	private NaverOAuthClient naverOAuthClient;
	@Mock
	private AuthService authService;
	@Mock
	private CookieUtil cookieUtil;
	@Mock
	private HttpServletRequest request;
	@Mock
	private HttpServletResponse response;

	private OAuthProperties oAuthProperties;

	@BeforeEach
	void setUp() {
		oAuthProperties = new OAuthProperties();
		oAuthProperties.setCallbackBaseUrl("https://api.meotto.io.kr");
		oAuthProperties.setSuccessRedirectUrl("https://meotto.io.kr");
		webOAuthService = new WebOAuthService(
			oAuthStateStore, kakaoOAuthClient, naverOAuthClient, authService, oAuthProperties, cookieUtil);
	}

	@Test
	void buildAuthorizeRedirectUrl_카카오는_state를_발급하고_브라우저에_바인딩_쿠키를_심는다() {
		when(oAuthStateStore.issue("kakao")).thenReturn("state-123");
		when(kakaoOAuthClient.buildAuthorizeUrl(
			"https://api.meotto.io.kr/api/auth/kakao/callback", "state-123"))
			.thenReturn("https://kauth.kakao.com/oauth/authorize?state=state-123");

		String result = webOAuthService.buildAuthorizeRedirectUrl("kakao", response);

		assertThat(result).isEqualTo("https://kauth.kakao.com/oauth/authorize?state=state-123");
		verify(cookieUtil).addOAuthStateCookie(response, "state-123", OAuthStateStore.TTL_SECONDS);
	}

	@Test
	void buildAuthorizeRedirectUrl_네이버는_state를_발급하고_브라우저에_바인딩_쿠키를_심는다() {
		when(oAuthStateStore.issue("naver")).thenReturn("state-456");
		when(naverOAuthClient.buildAuthorizeUrl(
			"https://api.meotto.io.kr/api/auth/naver/callback", "state-456"))
			.thenReturn("https://nid.naver.com/oauth2.0/authorize?state=state-456");

		String result = webOAuthService.buildAuthorizeRedirectUrl("naver", response);

		assertThat(result).isEqualTo("https://nid.naver.com/oauth2.0/authorize?state=state-456");
		verify(cookieUtil).addOAuthStateCookie(response, "state-456", OAuthStateStore.TTL_SECONDS);
	}

	@Test
	void buildAuthorizeRedirectUrl_지원하지_않는_provider면_예외() {
		assertThatThrownBy(() -> webOAuthService.buildAuthorizeRedirectUrl("apple", response))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(AuthErrorCode.UNSUPPORTED_PROVIDER));
		verify(oAuthStateStore, never()).issue(anyString());
	}

	@Test
	void handleCallback_provider_오류가_access_denied면_취소로_리다이렉트한다() {
		String result = webOAuthService.handleCallback("kakao", null, null, "access_denied", request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=cancelled");
		verify(oAuthStateStore, never()).validate(anyString(), anyString());
	}

	@Test
	void handleCallback_그외_provider_오류면_실패로_리다이렉트한다() {
		String result = webOAuthService.handleCallback(
			"kakao", null, null, "temporarily_unavailable", request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
	}

	@Test
	void handleCallback_지원하지_않는_provider면_실패로_리다이렉트한다() {
		String result = webOAuthService.handleCallback("apple", "code", "state", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
		verify(oAuthStateStore, never()).validate(anyString(), anyString());
	}

	@Test
	void handleCallback_바인딩_쿠키가_없으면_실패로_리다이렉트하고_state를_소비하지_않는다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn(null);

		String result = webOAuthService.handleCallback("kakao", "code", "state-123", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
		verify(oAuthStateStore, never()).validate(anyString(), anyString());
		verify(authService, never()).loginWithKakao(anyString(), eq(response));
	}

	@Test
	void handleCallback_바인딩_쿠키의_state가_파라미터_state와_다르면_실패로_리다이렉트한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("다른-브라우저에서-시작한-state");

		String result = webOAuthService.handleCallback("kakao", "code", "state-123", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
		verify(oAuthStateStore, never()).validate(anyString(), anyString());
	}

	@Test
	void handleCallback_state_검증에_실패하면_실패로_리다이렉트한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("invalid-state");
		when(oAuthStateStore.validate("kakao", "invalid-state")).thenReturn(false);

		String result = webOAuthService.handleCallback("kakao", "code", "invalid-state", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
	}

	@Test
	void handleCallback_코드_교환에_실패하면_실패로_리다이렉트한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("state-123");
		when(oAuthStateStore.validate("kakao", "state-123")).thenReturn(true);
		when(kakaoOAuthClient.exchangeCodeForAccessToken("code", "https://api.meotto.io.kr/api/auth/kakao/callback"))
			.thenThrow(new BusinessException(AuthErrorCode.OAUTH_CODE_EXCHANGE_FAILED, "kakao"));

		String result = webOAuthService.handleCallback("kakao", "code", "state-123", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/login?error=failed");
	}

	@Test
	void handleCallback_카카오_로그인_성공하고_handle이_없으면_signup으로_이동한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("state-123");
		when(oAuthStateStore.validate("kakao", "state-123")).thenReturn(true);
		when(kakaoOAuthClient.exchangeCodeForAccessToken("code", "https://api.meotto.io.kr/api/auth/kakao/callback"))
			.thenReturn("kakao-access-token");
		when(authService.loginWithKakao("kakao-access-token", response))
			.thenReturn(new LoginResponse(true, 1L));

		String result = webOAuthService.handleCallback("kakao", "code", "state-123", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/signup");
	}

	@Test
	void handleCallback_카카오_로그인_성공하고_handle이_있으면_홈으로_이동한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("state-123");
		when(oAuthStateStore.validate("kakao", "state-123")).thenReturn(true);
		when(kakaoOAuthClient.exchangeCodeForAccessToken("code", "https://api.meotto.io.kr/api/auth/kakao/callback"))
			.thenReturn("kakao-access-token");
		when(authService.loginWithKakao("kakao-access-token", response))
			.thenReturn(new LoginResponse(false, 1L));

		String result = webOAuthService.handleCallback("kakao", "code", "state-123", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/");
	}

	@Test
	void handleCallback_네이버는_코드교환에_state를_그대로_사용하고_성공하면_홈으로_이동한다() {
		when(cookieUtil.extractOAuthStateCookie(request)).thenReturn("state-456");
		when(oAuthStateStore.validate("naver", "state-456")).thenReturn(true);
		when(naverOAuthClient.exchangeCodeForAccessToken("code", "state-456"))
			.thenReturn("naver-access-token");
		when(authService.loginWithNaver("naver-access-token", response))
			.thenReturn(new LoginResponse(false, 2L));

		String result = webOAuthService.handleCallback("naver", "code", "state-456", null, request, response);

		assertThat(result).isEqualTo("https://meotto.io.kr/");
		verify(naverOAuthClient).exchangeCodeForAccessToken("code", "state-456");
	}
}
