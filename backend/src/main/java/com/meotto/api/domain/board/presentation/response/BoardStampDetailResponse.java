package com.meotto.api.domain.board.presentation.response;

import java.time.LocalDateTime;
import java.util.List;

import com.meotto.api.domain.board.domain.model.BoardStampDetail;

public record BoardStampDetailResponse(
	Long id,
	String senderNickname,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {

	public static BoardStampDetailResponse from(BoardStampDetail detail) {
		return new BoardStampDetailResponse(
			detail.id(), detail.senderNickname(), detail.keywords(), detail.message(), detail.createdAt());
	}
}
