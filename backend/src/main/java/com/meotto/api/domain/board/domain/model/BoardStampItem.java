package com.meotto.api.domain.board.domain.model;

import java.time.LocalDateTime;

public record BoardStampItem(
	Long id,
	String senderNickname,
	boolean read,
	LocalDateTime createdAt) {
}
