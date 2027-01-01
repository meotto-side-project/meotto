package com.meotto.api.domain.stamp.domain.entity;

import java.time.LocalDateTime;
import java.util.List;

import com.meotto.api.domain.stamp.domain.model.Stamp;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.global.common.entity.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "stamp")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class StampEntity extends BaseEntity {

	@Column(name = "sender_id", nullable = true)
	private Long senderId;

	@Column(name = "sender_type", nullable = false)
	@Enumerated(EnumType.STRING)
	private SenderType senderType;

	@Column(name = "receiver_id", nullable = false)
	private Long receiverId;

	@Column(nullable = true)
	private String message;

	@Column(name = "view_key", nullable = true)
	private String viewKey;

	@Column(name = "read_at", nullable = true)
	private LocalDateTime readAt;

	public static StampEntity from(Stamp model) {
		return new StampEntity(
			model.senderId(), model.senderType(), model.receiverId(), model.message(), model.viewKey(),
			model.readAt());
	}

	public Stamp toModel(List<String> keywords) {
		return new Stamp(
			getId(), senderId, senderType, receiverId, message, keywords, viewKey, readAt, getCreatedAt(),
			getUpdatedAt());
	}

	public void markAsRead() {
		if (this.readAt == null) {
			this.readAt = LocalDateTime.now();
		}
	}
}
