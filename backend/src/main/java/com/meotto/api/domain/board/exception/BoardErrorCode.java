package com.meotto.api.domain.board.exception;

import org.springframework.http.HttpStatus;

import com.meotto.api.global.exception.ErrorCode;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum BoardErrorCode implements ErrorCode {

	STAMP_NOT_FOUND(HttpStatus.NOT_FOUND, "존재하지 않거나 내가 받은 도장이 아닙니다.");

	private final HttpStatus status;
	private final String message;
}
