package com.meotto.api.domain.friend.application.service;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;
import com.meotto.api.domain.friend.domain.model.Friend;
import com.meotto.api.domain.friend.domain.model.FriendSearchResult;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.friend.exception.FriendErrorCode;
import com.meotto.api.domain.friend.presentation.request.AddFriendRequest;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class FriendService {

	private final FriendshipRepository friendshipRepository;
	private final MemberRepository memberRepository;

	@Transactional(readOnly = true)
	public List<FriendSearchResult> search(String query) {
		if (query == null || query.isBlank()) {
			return List.of();
		}

		Long memberId = SecurityUtil.getCurrentUserId();
		List<MemberEntity> members = memberRepository.searchByNicknameOrHandle(query, memberId);
		if (members.isEmpty()) {
			return List.of();
		}

		List<Long> memberIds = members.stream().map(MemberEntity::getId).toList();
		Set<Long> friendIds = friendshipRepository
			.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(memberId, memberIds)
			.stream()
			.map(FriendshipEntity::getFriendId)
			.collect(Collectors.toSet());

		return members.stream()
			.map(member -> new FriendSearchResult(
				member.getId(),
				member.getNickname(),
				member.getHandle(),
				member.getProfileImageUrl(),
				friendIds.contains(member.getId())))
			.toList();
	}

	public void addFriend(AddFriendRequest request) {
		Long memberId = SecurityUtil.getCurrentUserId();
		Long friendId = request.friendId();

		if (memberId.equals(friendId)) {
			throw new BusinessException(FriendErrorCode.CANNOT_ADD_SELF);
		}

		memberRepository.findByIdAndDeletedAtIsNull(friendId)
			.orElseThrow(() -> new BusinessException(FriendErrorCode.MEMBER_NOT_FOUND));

		if (friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(memberId, friendId)) {
			return;
		}

		friendshipRepository.save(FriendshipEntity.from(Friend.create(memberId, friendId)));
		friendshipRepository.save(FriendshipEntity.from(Friend.create(friendId, memberId)));
	}
}
