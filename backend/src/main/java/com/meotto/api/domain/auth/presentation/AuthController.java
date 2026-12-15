package com.meotto.api.domain.auth.presentation;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.auth.application.service.AuthService;
import com.meotto.api.domain.auth.presentation.request.AppleLoginRequest;
import com.meotto.api.domain.auth.presentation.request.KakaoLoginRequest;
import com.meotto.api.domain.auth.presentation.request.NaverLoginRequest;
import com.meotto.api.domain.auth.presentation.response.LoginResponse;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

	private final AuthService authService;

	@Operation(summary = "카카오 소셜 로그인")
	@PostMapping("/kakao")
	public LoginResponse loginWithKakao(
		@Valid
		@RequestBody
		KakaoLoginRequest request, HttpServletResponse response) {
		return authService.loginWithKakao(request.accessToken(), response);
	}

	@Operation(summary = "애플 소셜 로그인")
	@PostMapping("/apple")
	public LoginResponse loginWithApple(
		@Valid
		@RequestBody
		AppleLoginRequest request, HttpServletResponse response) {
		return authService.loginWithApple(request.identityToken(), response);
	}

	@Operation(summary = "네이버 소셜 로그인")
	@PostMapping("/naver")
	public LoginResponse loginWithNaver(
		@Valid
		@RequestBody
		NaverLoginRequest request, HttpServletResponse response) {
		return authService.loginWithNaver(request.accessToken(), response);
	}

	@Operation(summary = "토큰 재발급")
	@PostMapping("/reissue")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void reissue(
		@CookieValue("refresh_token")
		String refreshToken, HttpServletResponse response) {
		authService.reissue(refreshToken, response);
	}

	@Operation(summary = "로그아웃")
	@PostMapping("/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void logout(HttpServletResponse response) {
		authService.logout(response);
	}
}
