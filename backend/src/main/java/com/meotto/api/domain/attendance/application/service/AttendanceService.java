package com.meotto.api.domain.attendance.application.service;

import java.time.LocalDate;
import java.time.ZoneId;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.attendance.domain.entity.AttendanceEntity;
import com.meotto.api.domain.attendance.domain.model.Attendance;
import com.meotto.api.domain.attendance.domain.repository.AttendanceRepository;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AttendanceService {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

	private final AttendanceRepository attendanceRepository;

	public void checkIn() {
		Long memberId = SecurityUtil.getCurrentUserId();
		LocalDate today = LocalDate.now(SEOUL_ZONE);

		if (attendanceRepository.findByMemberIdAndAttendedDateAndDeletedAtIsNull(memberId, today).isPresent()) {
			return;
		}

		attendanceRepository.save(AttendanceEntity.from(Attendance.create(memberId, today)));
	}
}
