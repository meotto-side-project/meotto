package com.meotto.api.domain.stamp.presentation;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.stamp.application.service.StampService;
import com.meotto.api.domain.stamp.presentation.request.SendStampRequest;
import com.meotto.api.domain.stamp.presentation.response.SendStampResponse;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/stamps")
@RequiredArgsConstructor
@Validated
public class StampController {

	private final StampService stampService;

	@Operation(summary = "도장 전송")
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public SendStampResponse send(
		@Valid
		@RequestBody
		SendStampRequest request) {
		return SendStampResponse.from(stampService.send(request));
	}
}
