package com.meotto.api.domain.home.presentation.response;

import java.time.LocalDateTime;
import java.util.List;

import com.meotto.api.domain.home.domain.model.NewLetterItem;

public record NewLetterResponse(
	Long id,
	Long senderId,
	String displayName,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {

	public static NewLetterResponse from(NewLetterItem item) {
		return new NewLetterResponse(
			item.id(), item.senderId(), item.displayName(), item.keywords(), item.message(), item.createdAt());
	}
}
