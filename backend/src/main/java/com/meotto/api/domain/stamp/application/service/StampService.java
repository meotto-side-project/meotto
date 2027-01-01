package com.meotto.api.domain.stamp.application.service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.notification.domain.event.StampReceivedEvent;
import com.meotto.api.domain.sharelink.domain.entity.ShareLinkEntity;
import com.meotto.api.domain.sharelink.domain.repository.ShareLinkRepository;
import com.meotto.api.domain.sharelink.exception.ShareLinkErrorCode;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;
import com.meotto.api.domain.stamp.domain.model.Stamp;
import com.meotto.api.domain.stamp.domain.model.StampDetail;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.model.enums.StampKeyword;
import com.meotto.api.domain.stamp.domain.repository.StampKeywordRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.domain.stamp.exception.StampErrorCode;
import com.meotto.api.domain.stamp.presentation.request.SendStampRequest;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class StampService {

	private static final String GUEST_SENDER_DISPLAY_NAME = "누군가";
	private static final String WITHDRAWN_RECEIVER_DISPLAY_NAME = "탈퇴한 회원";

	private final StampRepository stampRepository;
	private final StampKeywordRepository stampKeywordRepository;
	private final FriendshipRepository friendshipRepository;
	private final ShareLinkRepository shareLinkRepository;
	private final MemberRepository memberRepository;
	private final ApplicationEventPublisher applicationEventPublisher;

	public Stamp send(SendStampRequest request) {
		validateSenderContext(request);

		List<String> keywords = request.keywords() == null ? List.of() : request.keywords();
		String message = normalizeMessage(request.message());
		validateKeywords(keywords);
		validateContent(keywords, message);

		Long senderId;
		SenderType senderType;
		Long receiverId;
		String viewKey;

		if (request.shareLinkToken() != null) {
			receiverId = resolveReceiverByShareLink(request.shareLinkToken());
			senderId = null;
			senderType = SenderType.GUEST;
			viewKey = generateViewKey();
		} else {
			Long currentUserId = SecurityUtil.getCurrentUserId();
			receiverId = request.receiverId();
			if (!friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(currentUserId, receiverId)) {
				throw new BusinessException(StampErrorCode.FRIEND_NOT_FOUND);
			}
			senderId = currentUserId;
			senderType = SenderType.MEMBER;
			viewKey = null;
		}

		StampEntity stampEntity = stampRepository.save(
			StampEntity.from(Stamp.create(senderId, senderType, receiverId, message, keywords, viewKey)));
		keywords.forEach(
			keyword -> stampKeywordRepository.save(StampKeywordEntity.of(stampEntity.getId(), keyword)));

		notifyReceiver(stampEntity);

		return stampEntity.toModel(keywords);
	}

	@Transactional(readOnly = true)
	public StampDetail getDetail(Long id, String viewKey) {
		StampEntity stampEntity = stampRepository.findByIdAndDeletedAtIsNull(id)
			.filter(entity -> isAuthorizedViewer(entity, viewKey))
			.orElseThrow(() -> new BusinessException(StampErrorCode.STAMP_NOT_FOUND));

		List<String> keywords = stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(id)
			.stream()
			.map(StampKeywordEntity::getKeyword)
			.toList();

		return new StampDetail(
			stampEntity.getId(), resolveReceiverDisplayName(stampEntity.getReceiverId()), keywords,
			stampEntity.getMessage(), stampEntity.getCreatedAt());
	}

	private boolean isAuthorizedViewer(StampEntity stampEntity, String viewKey) {
		if (stampEntity.getSenderType() == SenderType.MEMBER) {
			Long currentUserId = SecurityUtil.getCurrentUserId();
			return currentUserId != null && currentUserId.equals(stampEntity.getSenderId());
		}
		return viewKey != null && viewKey.equals(stampEntity.getViewKey());
	}

	private String resolveReceiverDisplayName(Long receiverId) {
		return memberRepository.findByIdAndDeletedAtIsNull(receiverId)
			.map(MemberEntity::getNickname)
			.orElse(WITHDRAWN_RECEIVER_DISPLAY_NAME);
	}

	private String generateViewKey() {
		return UUID.randomUUID().toString().replace("-", "");
	}

	private void validateSenderContext(SendStampRequest request) {
		boolean hasReceiverId = request.receiverId() != null;
		boolean hasShareLinkToken = request.shareLinkToken() != null;
		if (hasReceiverId == hasShareLinkToken) {
			throw new BusinessException(StampErrorCode.INVALID_SENDER_CONTEXT);
		}
	}

	private void validateKeywords(List<String> keywords) {
		boolean hasInvalidKeyword = keywords.stream().anyMatch(keyword -> !StampKeyword.isValidLabel(keyword));
		if (hasInvalidKeyword) {
			throw new BusinessException(StampErrorCode.INVALID_KEYWORD);
		}
	}

	private void validateContent(List<String> keywords, String message) {
		if (keywords.isEmpty() && message == null) {
			throw new BusinessException(StampErrorCode.EMPTY_CONTENT);
		}
	}

	private Long resolveReceiverByShareLink(String token) {
		ShareLinkEntity shareLink = shareLinkRepository.findByTokenAndDeletedAtIsNull(token)
			.orElseThrow(() -> new BusinessException(ShareLinkErrorCode.SHARE_LINK_NOT_FOUND));

		return memberRepository.findByIdAndDeletedAtIsNull(shareLink.getMemberId())
			.orElseThrow(() -> new BusinessException(ShareLinkErrorCode.SHARE_LINK_INVALID))
			.getId();
	}

	private String normalizeMessage(String message) {
		if (message == null) {
			return null;
		}
		String trimmed = message.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	private void notifyReceiver(StampEntity stampEntity) {
		resolveSenderDisplayName(stampEntity)
			.ifPresent(senderDisplayName -> applicationEventPublisher.publishEvent(
				new StampReceivedEvent(stampEntity.getReceiverId(), senderDisplayName, stampEntity.getId())));
	}

	private Optional<String> resolveSenderDisplayName(StampEntity stampEntity) {
		if (stampEntity.getSenderType() == SenderType.GUEST) {
			return Optional.of(GUEST_SENDER_DISPLAY_NAME);
		}
		return memberRepository.findByIdAndDeletedAtIsNull(stampEntity.getSenderId())
			.map(MemberEntity::getNickname);
	}
}
