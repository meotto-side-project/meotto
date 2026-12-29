package com.meotto.api.domain.attendance.domain.model;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record Attendance(
	Long id,
	Long memberId,
	LocalDate attendedDate,
	LocalDateTime createdAt) {

	public static Attendance create(Long memberId, LocalDate attendedDate) {
		return new Attendance(null, memberId, attendedDate, null);
	}
}
