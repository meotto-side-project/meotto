package com.meotto.api.domain.friend.presentation;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.friend.application.service.FriendService;
import com.meotto.api.domain.friend.presentation.request.AddFriendRequest;
import com.meotto.api.domain.friend.presentation.response.FriendListResponse;
import com.meotto.api.domain.friend.presentation.response.FriendProfileResponse;
import com.meotto.api.domain.friend.presentation.response.FriendSearchResponse;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/friends")
@RequiredArgsConstructor
@Validated
public class FriendController {

	private final FriendService friendService;

	@Operation(summary = "친구 검색")
	@GetMapping("/search")
	public List<FriendSearchResponse> searchFriends(
		@RequestParam(defaultValue = "")
		String query) {
		return friendService.search(query)
			.stream()
			.map(FriendSearchResponse::from)
			.toList();
	}

	@Operation(summary = "친구 추가")
	@PostMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void addFriend(
		@Valid
		@RequestBody
		AddFriendRequest request) {
		friendService.addFriend(request);
	}

	@Operation(summary = "친구 목록 조회")
	@GetMapping
	public List<FriendListResponse> listFriends() {
		return friendService.listFriends()
			.stream()
			.map(FriendListResponse::from)
			.toList();
	}

	@Operation(summary = "친구 단일 프로필 조회")
	@GetMapping("/{memberId}")
	public FriendProfileResponse getFriendProfile(
		@PathVariable
		@Positive
		Long memberId) {
		return FriendProfileResponse.from(friendService.getProfile(memberId));
	}
}
