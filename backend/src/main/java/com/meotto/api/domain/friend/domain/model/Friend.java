package com.meotto.api.domain.friend.domain.model;

import java.time.LocalDateTime;

public record Friend(
	Long id,
	Long memberId,
	Long friendId,
	LocalDateTime createdAt,
	LocalDateTime updatedAt) {

	public static Friend create(Long memberId, Long friendId) {
		return new Friend(null, memberId, friendId, null, null);
	}
}
