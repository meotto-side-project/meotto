package com.meotto.api.domain.auth.infrastructure.dto;

public record NaverProfileResponse(
	String resultcode,
	String message,
	NaverProfile response) {
}
