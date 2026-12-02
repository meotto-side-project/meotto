package com.meotto.api.domain.friend.domain.entity;

import com.meotto.api.domain.friend.domain.model.Friend;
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
@Table(name = "friendship", uniqueConstraints = {
	@UniqueConstraint(columnNames = {"member_id", "friend_id"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class FriendshipEntity extends BaseEntity {

	@Column(name = "member_id", nullable = false)
	private Long memberId;

	@Column(name = "friend_id", nullable = false)
	private Long friendId;

	public static FriendshipEntity from(Friend model) {
		return new FriendshipEntity(model.memberId(), model.friendId());
	}

	public Friend toModel() {
		return new Friend(getId(), memberId, friendId, getCreatedAt(), getUpdatedAt());
	}
}
