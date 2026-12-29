package com.meotto.api.domain.badge.presentation;

import java.util.List;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.badge.application.service.BadgeService;
import com.meotto.api.domain.badge.presentation.response.BadgeResponse;

import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/badges")
@RequiredArgsConstructor
@Validated
public class BadgeController {

	private final BadgeService badgeService;

	@Operation(summary = "내 배지 목록 조회")
	@GetMapping("/me")
	public List<BadgeResponse> getMyBadges() {
		return badgeService.getMyBadges()
			.stream()
			.map(BadgeResponse::from)
			.toList();
	}
}
