package com.meotto.api.domain.auth.infrastructure.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record NaverProfile(
	String id,
	String nickname,
	@JsonProperty("profile_image") String profileImage) {
}
