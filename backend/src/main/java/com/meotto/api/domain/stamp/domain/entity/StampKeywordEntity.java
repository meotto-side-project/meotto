package com.meotto.api.domain.stamp.domain.entity;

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
@Table(name = "stamp_keyword", uniqueConstraints = {
	@UniqueConstraint(columnNames = {"stamp_id", "keyword"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class StampKeywordEntity extends BaseEntity {

	@Column(name = "stamp_id", nullable = false)
	private Long stampId;

	@Column(nullable = false)
	private String keyword;

	public static StampKeywordEntity of(Long stampId, String keyword) {
		return new StampKeywordEntity(stampId, keyword);
	}
}
