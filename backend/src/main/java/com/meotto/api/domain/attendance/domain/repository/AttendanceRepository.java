package com.meotto.api.domain.attendance.domain.repository;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.meotto.api.domain.attendance.domain.entity.AttendanceEntity;

public interface AttendanceRepository extends JpaRepository<AttendanceEntity, Long> {

	Optional<AttendanceEntity> findByMemberIdAndAttendedDateAndDeletedAtIsNull(Long memberId, LocalDate attendedDate);

	long countByMemberIdAndDeletedAtIsNull(Long memberId);
}
