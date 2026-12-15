package com.meotto.api.domain.stamp.domain.model;

import java.time.LocalDateTime;
import java.util.List;

import com.meotto.api.domain.stamp.domain.model.enums.SenderType;

public record Stamp(
	Long id,
	Long senderId,
	SenderType senderType,
	Long receiverId,
	String message,
	List<String> keywords,
	LocalDateTime readAt,
	LocalDateTime createdAt,
	LocalDateTime updatedAt) {

	public static Stamp create(
		Long senderId, SenderType senderType, Long receiverId, String message, List<String> keywords) {
		return new Stamp(null, senderId, senderType, receiverId, message, keywords, null, null, null);
	}
}
