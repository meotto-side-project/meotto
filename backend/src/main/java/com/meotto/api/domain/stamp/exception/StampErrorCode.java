package com.meotto.api.domain.stamp.exception;

import org.springframework.http.HttpStatus;

import com.meotto.api.global.exception.ErrorCode;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum StampErrorCode implements ErrorCode {

	INVALID_SENDER_CONTEXT(HttpStatus.BAD_REQUEST, "receiverId와 shareLinkToken 중 정확히 하나만 보내야 합니다."),
	FRIEND_NOT_FOUND(HttpStatus.NOT_FOUND, "친구 관계가 아닌 상대에게는 도장을 보낼 수 없습니다."),
	EMPTY_CONTENT(HttpStatus.BAD_REQUEST, "키워드 또는 메시지 중 하나는 입력해야 합니다."),
	INVALID_KEYWORD(HttpStatus.BAD_REQUEST, "키워드는 정해진 10종 중에서만 선택할 수 있습니다."),
	STAMP_NOT_FOUND(HttpStatus.NOT_FOUND, "존재하지 않거나 조회 권한이 없는 도장입니다.");

	private final HttpStatus status;
	private final String message;
}
