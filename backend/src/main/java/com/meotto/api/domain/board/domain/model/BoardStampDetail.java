package com.meotto.api.domain.board.domain.model;

import java.time.LocalDateTime;
import java.util.List;

public record BoardStampDetail(
	Long id,
	String senderNickname,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {
}
