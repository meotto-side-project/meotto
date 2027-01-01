package com.meotto.api.domain.stamp.domain.model;

import java.time.LocalDateTime;
import java.util.List;

public record StampDetail(
	Long id,
	String receiverNickname,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {
}
