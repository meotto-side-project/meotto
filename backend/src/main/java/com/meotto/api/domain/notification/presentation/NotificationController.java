package com.meotto.api.domain.notification.presentation;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.notification.application.service.NotificationService;
import com.meotto.api.domain.notification.presentation.request.FcmTokenRequest;

import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Validated
public class NotificationController {

	private final NotificationService notificationService;

	@Operation(summary = "FCM 토큰 등록")
	@PostMapping("/fcm-token")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void registerFcmToken(
		@RequestBody
		FcmTokenRequest request) {
		notificationService.registerFcmToken(request);
	}

	@Operation(summary = "FCM 토큰 해제")
	@DeleteMapping("/fcm-token")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void unregisterFcmToken() {
		notificationService.unregisterFcmToken();
	}
}
