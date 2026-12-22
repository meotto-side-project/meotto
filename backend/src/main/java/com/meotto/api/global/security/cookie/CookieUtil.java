package com.meotto.api.global.security.cookie;

import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import com.meotto.api.global.security.jwt.JwtProperties;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class CookieUtil {

	private static final String ACCESS_TOKEN_COOKIE = "access_token";
	private static final String REFRESH_TOKEN_COOKIE = "refresh_token";
	private static final String OAUTH_STATE_COOKIE = "oauth_csrf_state";

	private final CookieProperties cookieProperties;
	private final JwtProperties jwtProperties;

	public void addAccessTokenCookie(HttpServletResponse response, String token) {
		addCookie(response, ACCESS_TOKEN_COOKIE, token, (int)(jwtProperties.getAccessExpiration() / 1000));
	}

	public void addRefreshTokenCookie(HttpServletResponse response, String token) {
		addCookie(response, REFRESH_TOKEN_COOKIE, token, (int)(jwtProperties.getRefreshExpiration() / 1000));
	}

	public void deleteCookies(HttpServletResponse response) {
		addCookie(response, ACCESS_TOKEN_COOKIE, "", 0);
		addCookie(response, REFRESH_TOKEN_COOKIE, "", 0);
	}

	public String extractAccessToken(HttpServletRequest request) {
		return extractCookie(request, ACCESS_TOKEN_COOKIE);
	}

	public String extractRefreshToken(HttpServletRequest request) {
		return extractCookie(request, REFRESH_TOKEN_COOKIE);
	}

	public void addOAuthStateCookie(HttpServletResponse response, String state, long maxAgeSeconds) {
		addCookie(response, OAUTH_STATE_COOKIE, state, (int)maxAgeSeconds);
	}

	public void deleteOAuthStateCookie(HttpServletResponse response) {
		addCookie(response, OAUTH_STATE_COOKIE, "", 0);
	}

	public String extractOAuthStateCookie(HttpServletRequest request) {
		return extractCookie(request, OAUTH_STATE_COOKIE);
	}

	private void addCookie(HttpServletResponse response, String name, String value, int maxAge) {
		ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
			.httpOnly(true)
			.secure(cookieProperties.isSecure())
			.sameSite(cookieProperties.getSameSite())
			.path(cookieProperties.getPath())
			.maxAge(maxAge);

		if (!cookieProperties.getDomain().isEmpty()) {
			builder.domain(cookieProperties.getDomain());
		}

		response.addHeader("Set-Cookie", builder.build().toString());
	}

	private String extractCookie(HttpServletRequest request, String name) {
		Cookie[] cookies = request.getCookies();
		if (cookies == null) {
			return null;
		}
		for (Cookie cookie : cookies) {
			if (name.equals(cookie.getName())) {
				return cookie.getValue();
			}
		}
		return null;
	}
}
