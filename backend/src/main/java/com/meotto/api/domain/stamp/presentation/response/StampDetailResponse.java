package com.meotto.api.domain.stamp.presentation.response;

import java.time.LocalDateTime;
import java.util.List;

import com.meotto.api.domain.stamp.domain.model.StampDetail;

public record StampDetailResponse(
	Long id,
	String receiverNickname,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {

	public static StampDetailResponse from(StampDetail detail) {
		return new StampDetailResponse(
			detail.id(), detail.receiverNickname(), detail.keywords(), detail.message(), detail.createdAt());
	}
}
