package com.meotto.api.domain.friend.domain.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;

public interface FriendshipRepository extends JpaRepository<FriendshipEntity, Long> {

	boolean existsByMemberIdAndFriendIdAndDeletedAtIsNull(Long memberId, Long friendId);

	List<FriendshipEntity> findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(
		Long memberId, Collection<Long> friendIds);

	List<FriendshipEntity> findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long memberId);

	long countByMemberIdAndDeletedAtIsNull(Long memberId);
}
