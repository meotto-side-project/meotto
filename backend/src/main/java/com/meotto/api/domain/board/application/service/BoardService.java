package com.meotto.api.domain.board.application.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.board.domain.model.BoardStampDetail;
import com.meotto.api.domain.board.domain.model.BoardStampItem;
import com.meotto.api.domain.board.domain.model.FriendExchangeItem;
import com.meotto.api.domain.board.domain.model.TopKeywordItem;
import com.meotto.api.domain.board.exception.BoardErrorCode;
import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.model.enums.StampKeyword;
import com.meotto.api.domain.stamp.domain.repository.KeywordCountProjection;
import com.meotto.api.domain.stamp.domain.repository.StampKeywordRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.common.response.PageResponse;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class BoardService {

	private final StampRepository stampRepository;
	private final StampKeywordRepository stampKeywordRepository;
	private final MemberRepository memberRepository;
	private final FriendshipRepository friendshipRepository;

	@Transactional(readOnly = true)
	public PageResponse<BoardStampItem> getMyStamps(int page, int size) {
		Long receiverId = SecurityUtil.getCurrentUserId();

		Page<StampEntity> stampPage = stampRepository.findAllByReceiverIdAndDeletedAtIsNull(
			receiverId, PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "createdAt")));

		Map<Long, MemberEntity> memberById = findSenderMembers(stampPage.getContent());

		List<BoardStampItem> items = stampPage.getContent().stream()
			.map(stamp -> new BoardStampItem(
				stamp.getId(),
				resolveDisplayName(stamp, memberById),
				stamp.getReadAt() != null,
				stamp.getCreatedAt()))
			.toList();

		return new PageResponse<>(items, stampPage.getTotalElements(), page, size);
	}

	@Transactional(readOnly = true)
	public List<TopKeywordItem> getTopKeywords(int limit) {
		Long receiverId = SecurityUtil.getCurrentUserId();

		List<String> keywordOrder = StampKeyword.labels();

		return stampKeywordRepository.countByReceiverIdGroupByKeyword(receiverId).stream()
			.sorted(Comparator
				.comparingLong(KeywordCountProjection::getCount).reversed()
				.thenComparingInt(projection -> keywordOrder.indexOf(projection.getKeyword())))
			.limit(limit)
			.map(projection -> new TopKeywordItem(projection.getKeyword(), projection.getCount()))
			.toList();
	}

	@Transactional(readOnly = true)
	public BoardStampDetail getStampDetail(Long stampId) {
		Long receiverId = SecurityUtil.getCurrentUserId();

		StampEntity stamp = stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(stampId, receiverId)
			.orElseThrow(() -> new BusinessException(BoardErrorCode.STAMP_NOT_FOUND));

		Map<Long, MemberEntity> memberById = findSenderMembers(List.of(stamp));
		List<String> keywords = stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(stampId)
			.stream()
			.map(StampKeywordEntity::getKeyword)
			.toList();

		return new BoardStampDetail(
			stamp.getId(), resolveDisplayName(stamp, memberById), keywords, stamp.getMessage(),
			stamp.getCreatedAt());
	}

	private Map<Long, MemberEntity> findSenderMembers(List<StampEntity> stamps) {
		List<Long> senderIds = stamps.stream()
			.filter(stamp -> stamp.getSenderType() == SenderType.MEMBER)
			.map(StampEntity::getSenderId)
			.filter(Objects::nonNull)
			.distinct()
			.toList();

		if (senderIds.isEmpty()) {
			return Map.of();
		}

		return memberRepository.findAllByIdInAndDeletedAtIsNull(senderIds)
			.stream()
			.collect(Collectors.toMap(MemberEntity::getId, Function.identity()));
	}

	private String resolveDisplayName(StampEntity stamp, Map<Long, MemberEntity> memberById) {
		if (stamp.getSenderType() == SenderType.GUEST || stamp.getSenderId() == null) {
			return null;
		}

		MemberEntity member = memberById.get(stamp.getSenderId());
		return member == null ? null : member.getNickname();
	}

	@Transactional(readOnly = true)
	public List<FriendExchangeItem> getMyFriendExchanges() {
		Long memberId = SecurityUtil.getCurrentUserId();

		List<FriendshipEntity> friendships = friendshipRepository
			.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(memberId);

		if (friendships.isEmpty()) {
			return List.of();
		}

		List<Long> friendIds = friendships.stream().map(FriendshipEntity::getFriendId).toList();

		Map<Long, Long> exchangeCountByFriendId = countExchangesByFriendId(memberId, friendIds);

		Map<Long, MemberEntity> memberById = memberRepository.findAllByIdInAndDeletedAtIsNull(friendIds)
			.stream()
			.collect(Collectors.toMap(MemberEntity::getId, Function.identity()));

		return friendships.stream()
			.filter(friendship -> memberById.containsKey(friendship.getFriendId()))
			.map(friendship -> {
				MemberEntity friend = memberById.get(friendship.getFriendId());
				long exchangeCount = exchangeCountByFriendId.getOrDefault(friendship.getFriendId(), 0L);
				return new FriendExchangeItem(
					friendship.getFriendId(), friend.getNickname(), friend.getProfileImageUrl(), exchangeCount);
			})
			.sorted(Comparator.comparingLong(FriendExchangeItem::exchangeCount).reversed())
			.toList();
	}

	private Map<Long, Long> countExchangesByFriendId(Long memberId, List<Long> friendIds) {
		List<StampEntity> stamps = stampRepository.findAllExchangedWithFriends(memberId, friendIds);

		return stamps.stream()
			.collect(Collectors.groupingBy(
				stamp -> resolveOtherPartyId(stamp, memberId), Collectors.counting()));
	}

	private Long resolveOtherPartyId(StampEntity stamp, Long memberId) {
		return Objects.equals(stamp.getSenderId(), memberId) ? stamp.getReceiverId() : stamp.getSenderId();
	}
}
