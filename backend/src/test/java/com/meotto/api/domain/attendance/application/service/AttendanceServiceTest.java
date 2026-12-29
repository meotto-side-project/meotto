package com.meotto.api.domain.attendance.application.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.attendance.domain.entity.AttendanceEntity;
import com.meotto.api.domain.attendance.domain.model.Attendance;
import com.meotto.api.domain.attendance.domain.repository.AttendanceRepository;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

	@InjectMocks
	private AttendanceService attendanceService;

	@Mock
	private AttendanceRepository attendanceRepository;

	@Test
	void checkIn_오늘_첫_체크인이면_저장한다() {
		LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
		when(attendanceRepository.findByMemberIdAndAttendedDateAndDeletedAtIsNull(1L, today))
			.thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			attendanceService.checkIn();

			verify(attendanceRepository).save(any(AttendanceEntity.class));
		}
	}

	@Test
	void checkIn_이미_오늘_체크인했으면_저장하지_않는다() {
		LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
		AttendanceEntity existing = AttendanceEntity.from(Attendance.create(1L, today));
		ReflectionTestUtils.setField(existing, "id", 1L);
		when(attendanceRepository.findByMemberIdAndAttendedDateAndDeletedAtIsNull(1L, today))
			.thenReturn(Optional.of(existing));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			attendanceService.checkIn();

			verify(attendanceRepository, never()).save(any());
		}
	}
}
