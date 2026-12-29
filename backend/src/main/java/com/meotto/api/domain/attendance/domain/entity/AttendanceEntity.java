package com.meotto.api.domain.attendance.domain.entity;

import java.time.LocalDate;

import com.meotto.api.domain.attendance.domain.model.Attendance;
import com.meotto.api.global.common.entity.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "attendance", uniqueConstraints = {
	@UniqueConstraint(columnNames = {"member_id", "attended_date"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class AttendanceEntity extends BaseEntity {

	@Column(name = "member_id", nullable = false)
	private Long memberId;

	@Column(name = "attended_date", nullable = false)
	private LocalDate attendedDate;

	public static AttendanceEntity from(Attendance model) {
		return new AttendanceEntity(model.memberId(), model.attendedDate());
	}

	public Attendance toModel() {
		return new Attendance(getId(), memberId, attendedDate, getCreatedAt());
	}
}
