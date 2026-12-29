package com.meotto.api.domain.attendance.presentation;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.attendance.application.service.AttendanceService;

import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
@Validated
public class AttendanceController {

	private final AttendanceService attendanceService;

	@Operation(summary = "출석 체크인")
	@PostMapping("/check-in")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void checkIn() {
		attendanceService.checkIn();
	}
}
