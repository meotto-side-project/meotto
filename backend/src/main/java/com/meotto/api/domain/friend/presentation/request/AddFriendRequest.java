package com.meotto.api.domain.friend.presentation.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AddFriendRequest(
	@NotNull @Positive Long friendId) {
}
