package com.meotto.api.domain.home.domain.model;

import java.time.LocalDateTime;

public record HomeShelfItem(
	Long id,
	String displayName,
	boolean read,
	LocalDateTime createdAt) {
}
