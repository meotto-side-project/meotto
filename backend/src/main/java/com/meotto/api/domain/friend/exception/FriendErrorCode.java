package com.meotto.api.domain.friend.exception;

import org.springframework.http.HttpStatus;

import com.meotto.api.global.exception.ErrorCode;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum FriendErrorCode implements ErrorCode {

	CANNOT_ADD_SELF(HttpStatus.BAD_REQUEST, "자기 자신은 친구로 추가할 수 없습니다."),
	MEMBER_NOT_FOUND(HttpStatus.NOT_FOUND, "해당 회원을 찾을 수 없습니다.");

	private final HttpStatus status;
	private final String message;
}
