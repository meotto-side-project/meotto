package com.meotto.api.domain.board.presentation.response;

import java.time.LocalDateTime;

import com.meotto.api.domain.board.domain.model.BoardStampItem;

public record BoardStampResponse(
	Long id,
	String senderNickname,
	boolean read,
	LocalDateTime createdAt) {

	public static BoardStampResponse from(BoardStampItem item) {
		return new BoardStampResponse(item.id(), item.senderNickname(), item.read(), item.createdAt());
	}
}
