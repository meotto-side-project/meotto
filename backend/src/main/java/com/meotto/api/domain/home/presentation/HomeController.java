package com.meotto.api.domain.home.presentation;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.home.application.service.HomeService;
import com.meotto.api.domain.home.presentation.request.MarkLettersReadRequest;
import com.meotto.api.domain.home.presentation.response.GuestHomeResponse;
import com.meotto.api.domain.home.presentation.response.HomeResponse;
import com.meotto.api.domain.home.presentation.response.NewLetterResponse;

import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/home")
@RequiredArgsConstructor
@Validated
public class HomeController {

	private final HomeService homeService;

	@Operation(summary = "홈 상태 조회")
	@GetMapping
	public HomeResponse getHome() {
		return HomeResponse.from(homeService.getHome());
	}

	@Operation(summary = "비회원 홈 조회")
	@GetMapping("/guest")
	public GuestHomeResponse getGuestHome(
		@RequestParam
		String token) {
		return GuestHomeResponse.from(homeService.getGuestHome(token));
	}

	@Operation(summary = "새 편지 목록 조회")
	@GetMapping("/new-letters")
	public List<NewLetterResponse> listNewLetters() {
		return homeService.listNewLetters().stream().map(NewLetterResponse::from).toList();
	}

	@Operation(summary = "새 편지 읽음 처리")
	@PostMapping("/new-letters/read")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void markLettersRead(
		@RequestBody
		MarkLettersReadRequest request) {
		homeService.markLettersRead(request.ids());
	}
}
