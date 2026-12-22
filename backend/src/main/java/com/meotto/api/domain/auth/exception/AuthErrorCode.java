package com.meotto.api.domain.auth.exception;

import org.springframework.http.HttpStatus;

import com.meotto.api.global.exception.ErrorCode;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum AuthErrorCode implements ErrorCode {

	INVALID_KAKAO_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 카카오 액세스 토큰입니다."),
	INVALID_APPLE_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 애플 identityToken입니다."),
	INVALID_NAVER_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 네이버 액세스 토큰입니다."),
	REFRESH_TOKEN_NOT_FOUND(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 존재하지 않습니다. 다시 로그인해주세요."),
	INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 리프레시 토큰입니다."),
	UNSUPPORTED_PROVIDER(HttpStatus.BAD_REQUEST, "지원하지 않는 소셜 로그인 provider입니다. (provider: %s)"),
	OAUTH_CODE_EXCHANGE_FAILED(HttpStatus.BAD_GATEWAY, "소셜 로그인 인가 코드 교환에 실패했습니다. (provider: %s)");

	private final HttpStatus status;
	private final String message;
}
