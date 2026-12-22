package com.meotto.api.domain.home.domain.model;

import java.time.LocalDateTime;
import java.util.List;

public record NewLetterItem(
	Long id,
	Long senderId,
	String displayName,
	List<String> keywords,
	String message,
	LocalDateTime createdAt) {
}
