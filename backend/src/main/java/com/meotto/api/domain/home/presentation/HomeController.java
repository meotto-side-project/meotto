package com.meotto.api.domain.home.presentation;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.home.application.service.HomeService;
import com.meotto.api.domain.home.presentation.response.GuestHomeResponse;
import com.meotto.api.domain.home.presentation.response.HomeResponse;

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
}
