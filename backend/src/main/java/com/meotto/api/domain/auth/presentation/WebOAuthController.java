package com.meotto.api.domain.auth.presentation;

import java.io.IOException;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.auth.application.service.WebOAuthService;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class WebOAuthController {

	private final WebOAuthService webOAuthService;

	@Operation(summary = "웹 소셜 로그인 시작")
	@GetMapping("/{provider}/authorize")
	public void authorize(
		@PathVariable
		String provider, HttpServletResponse response) throws IOException {
		response.sendRedirect(webOAuthService.buildAuthorizeRedirectUrl(provider, response));
	}

	@Operation(summary = "웹 소셜 로그인 콜백")
	@GetMapping("/{provider}/callback")
	public void callback(
		@PathVariable
		String provider,
		@RequestParam(required = false)
		String code,
		@RequestParam(required = false)
		String state,
		@RequestParam(required = false)
		String error,
		HttpServletRequest request, HttpServletResponse response) throws IOException {
		response.sendRedirect(webOAuthService.handleCallback(provider, code, state, error, request, response));
	}
}
