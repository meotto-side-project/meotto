package com.meotto.api.domain.stamp.presentation.response;

import java.time.LocalDateTime;

import com.meotto.api.domain.stamp.domain.model.Stamp;

public record SendStampResponse(Long id, LocalDateTime createdAt, String viewKey) {

	public static SendStampResponse from(Stamp stamp) {
		return new SendStampResponse(stamp.id(), stamp.createdAt(), stamp.viewKey());
	}
}
