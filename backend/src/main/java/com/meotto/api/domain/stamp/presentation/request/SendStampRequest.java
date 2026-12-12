package com.meotto.api.domain.stamp.presentation.request;

import java.util.List;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record SendStampRequest(
	@Positive Long receiverId,
	String shareLinkToken,
	@Size(max = 10) List<String> keywords,
	String message) {
}
