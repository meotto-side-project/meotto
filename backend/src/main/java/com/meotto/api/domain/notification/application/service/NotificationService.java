package com.meotto.api.domain.notification.application.service;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.member.exception.MemberErrorCode;
import com.meotto.api.domain.notification.presentation.request.FcmTokenRequest;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

	private final MemberRepository memberRepository;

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

	private MemberEntity getCurrentMemberEntity() {
		Long userId = SecurityUtil.getCurrentUserId();
		return memberRepository.findByIdAndDeletedAtIsNull(userId)
			.orElseThrow(() -> new BusinessException(MemberErrorCode.MEMBER_NOT_FOUND));
	}
}
