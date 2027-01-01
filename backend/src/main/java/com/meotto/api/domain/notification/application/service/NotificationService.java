package com.meotto.api.domain.notification.application.service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.member.exception.MemberErrorCode;
import com.meotto.api.domain.notification.domain.event.StampReceivedEvent;
import com.meotto.api.domain.notification.presentation.request.FcmTokenRequest;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.infrastructure.fcm.FcmMessage;
import com.meotto.api.global.infrastructure.fcm.FcmSender;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

	private final MemberRepository memberRepository;
	private final FcmSender fcmSender;

	public void registerFcmToken(FcmTokenRequest request) {
		MemberEntity member = getCurrentMemberEntity();
		member.updateLastActiveAt(LocalDateTime.now());

		String fcmToken = request.fcmToken();
		if (fcmToken == null) {
			return;
		}

		Optional<MemberEntity> existingOwner = memberRepository.findByFcmTokenAndDeletedAtIsNull(fcmToken);
		existingOwner
			.filter(owner -> !owner.getId().equals(member.getId()))
			.ifPresent(owner -> owner.updateFcmToken(null));

		member.updateFcmToken(fcmToken);
	}

	public void unregisterFcmToken() {
		MemberEntity member = getCurrentMemberEntity();
		member.updateLastActiveAt(LocalDateTime.now());
		member.updateFcmToken(null);
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	@Transactional(propagation = Propagation.NOT_SUPPORTED)
	public void handleStampReceived(StampReceivedEvent event) {
		notifyNewStamp(event.receiverId(), event.senderDisplayName(), event.stampId());
	}

	public void notifyNewStamp(Long receiverId, String senderDisplayName, Long stampId) {
		resolveSendableMember(receiverId).ifPresent(member -> {
			FcmMessage fcmMessage = FcmMessage.of(
				senderDisplayName,
				"띵동! " + senderDisplayName + "님이 보낸 새 토마토가 도착했어요.",
				Map.of("type", "stamp", "stampId", String.valueOf(stampId)));
			fcmSender.sendToToken(member.getFcmToken(), fcmMessage);
		});
	}

	public void notifyRottenTomato(Long memberId) {
		resolveSendableMember(memberId).ifPresent(member -> {
			FcmMessage fcmMessage = FcmMessage.of(
				"Meotto",
				member.getNickname() + "님의 토마토가 썩고 있어요!",
				Map.of("type", "home"));
			fcmSender.sendToToken(member.getFcmToken(), fcmMessage);
		});
	}

	public void notifySendReminder(Long memberId) {
		resolveSendableMember(memberId).ifPresent(member -> {
			FcmMessage fcmMessage = FcmMessage.of(
				"오늘도 멋토를 보내볼까요?",
				"친구에게 오늘의 토마토를 전달해보세요.",
				Map.of("type", "home"));
			fcmSender.sendToToken(member.getFcmToken(), fcmMessage);
		});
	}

	private Optional<MemberEntity> resolveSendableMember(Long memberId) {
		Optional<MemberEntity> member = memberRepository.findByIdAndDeletedAtIsNull(memberId);
		if (member.isEmpty()) {
			return Optional.empty();
		}

		MemberEntity entity = member.get();
		if (Boolean.FALSE.equals(entity.getNotificationEnabled())) {
			return Optional.empty();
		}

		if (entity.getFcmToken() == null) {
			return Optional.empty();
		}

		return member;
	}

	private MemberEntity getCurrentMemberEntity() {
		Long userId = SecurityUtil.getCurrentUserId();
		return memberRepository.findByIdAndDeletedAtIsNull(userId)
			.orElseThrow(() -> new BusinessException(MemberErrorCode.MEMBER_NOT_FOUND));
	}
}
