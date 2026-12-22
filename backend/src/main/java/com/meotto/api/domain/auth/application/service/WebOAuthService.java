package com.meotto.api.domain.auth.application.service;

import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;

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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebOAuthService {

	private static final Set<String> SUPPORTED_PROVIDERS = Set.of("kakao", "naver");
	private static final String ACCESS_DENIED = "access_denied";

	private final OAuthStateStore oAuthStateStore;
	private final KakaoOAuthClient kakaoOAuthClient;
	private final NaverOAuthClient naverOAuthClient;
	private final AuthService authService;
	private final OAuthProperties oAuthProperties;
	private final CookieUtil cookieUtil;

	public String buildAuthorizeRedirectUrl(String provider, HttpServletResponse response) {
		String normalized = normalizeSupportedProvider(provider);
		String state = oAuthStateStore.issue(normalized);
		cookieUtil.addOAuthStateCookie(response, state, OAuthStateStore.TTL_SECONDS);
		String redirectUri = buildCallbackUri(normalized);

		if (normalized.equals("kakao")) {
			return kakaoOAuthClient.buildAuthorizeUrl(redirectUri, state);
		}
		return naverOAuthClient.buildAuthorizeUrl(redirectUri, state);
	}

	public String handleCallback(String provider, String code, String state, String error,
		HttpServletRequest request, HttpServletResponse response) {
		String cookieState = cookieUtil.extractOAuthStateCookie(request);
		cookieUtil.deleteOAuthStateCookie(response);

		if (error != null) {
			return buildLoginRedirect(ACCESS_DENIED.equals(error) ? "cancelled" : "failed");
		}

		String normalized = provider == null ? null : provider.toLowerCase(Locale.ROOT);
		if (!SUPPORTED_PROVIDERS.contains(normalized)) {
			return buildLoginRedirect("failed");
		}

		if (cookieState == null || !cookieState.equals(state)) {
			return buildLoginRedirect("failed");
		}

		if (!oAuthStateStore.validate(normalized, state)) {
			return buildLoginRedirect("failed");
		}

		try {
			LoginResponse loginResponse = login(normalized, code, state, response);
			return loginResponse.needsProfileSetup() ? buildWebRedirect("/signup") : buildWebRedirect("/");
		} catch (Exception e) {
			log.warn("웹 OAuth 콜백 처리 실패 (provider: {})", normalized, e);
			return buildLoginRedirect("failed");
		}
	}

	private LoginResponse login(String provider, String code, String state, HttpServletResponse response) {
		String redirectUri = buildCallbackUri(provider);
		if (provider.equals("kakao")) {
			String accessToken = kakaoOAuthClient.exchangeCodeForAccessToken(code, redirectUri);
			return authService.loginWithKakao(accessToken, response);
		}
		String accessToken = naverOAuthClient.exchangeCodeForAccessToken(code, state);
		return authService.loginWithNaver(accessToken, response);
	}

	private String normalizeSupportedProvider(String provider) {
		String normalized = provider == null ? null : provider.toLowerCase(Locale.ROOT);
		if (!SUPPORTED_PROVIDERS.contains(normalized)) {
			throw new BusinessException(AuthErrorCode.UNSUPPORTED_PROVIDER, provider);
		}
		return normalized;
	}

	private String buildCallbackUri(String provider) {
		return oAuthProperties.getCallbackBaseUrl() + "/api/auth/" + provider + "/callback";
	}

	private String buildLoginRedirect(String errorCode) {
		return buildWebRedirect("/login?error=" + errorCode);
	}

	private String buildWebRedirect(String path) {
		return oAuthProperties.getSuccessRedirectUrl() + path;
	}
}
