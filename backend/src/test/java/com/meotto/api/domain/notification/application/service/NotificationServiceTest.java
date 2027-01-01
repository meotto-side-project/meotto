package com.meotto.api.domain.notification.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.notification.presentation.request.FcmTokenRequest;
import com.meotto.api.global.infrastructure.fcm.FcmMessage;
import com.meotto.api.global.infrastructure.fcm.FcmSender;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

	@InjectMocks
	private NotificationService notificationService;

	@Mock
	private MemberRepository memberRepository;

	@Mock
	private FcmSender fcmSender;

	private MemberEntity memberEntity(Long id) {
		MemberEntity entity = MemberEntity.from(Member.create("닉네임", null, OAuthProvider.KAKAO, "providerId" + id));
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	@Test
	void registerFcmToken_같은_토큰을_가진_다른_회원이_없으면_그대로_저장하고_lastActiveAt을_갱신한다() {
		MemberEntity member = memberEntity(1L);
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));
		when(memberRepository.findByFcmTokenAndDeletedAtIsNull("token-a")).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.registerFcmToken(new FcmTokenRequest("token-a"));

			assertThat(member.getFcmToken()).isEqualTo("token-a");
			assertThat(member.getLastActiveAt()).isNotNull();
		}
	}

	@Test
	void registerFcmToken_같은_토큰을_가진_다른_회원이_있으면_그_회원의_토큰을_비운다() {
		MemberEntity member = memberEntity(1L);
		MemberEntity otherOwner = memberEntity(2L);
		otherOwner.updateFcmToken("token-shared");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));
		when(memberRepository.findByFcmTokenAndDeletedAtIsNull("token-shared")).thenReturn(Optional.of(otherOwner));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.registerFcmToken(new FcmTokenRequest("token-shared"));

			assertThat(member.getFcmToken()).isEqualTo("token-shared");
			assertThat(otherOwner.getFcmToken()).isNull();
		}
	}

	@Test
	void registerFcmToken_본인이_같은_토큰을_다시_등록하면_비우지_않는다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-mine");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));
		when(memberRepository.findByFcmTokenAndDeletedAtIsNull("token-mine")).thenReturn(Optional.of(member));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.registerFcmToken(new FcmTokenRequest("token-mine"));

			assertThat(member.getFcmToken()).isEqualTo("token-mine");
		}
	}

	@Test
	void registerFcmToken_fcmToken이_null이면_토큰은_유지하고_lastActiveAt만_갱신한다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-existing");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.registerFcmToken(new FcmTokenRequest(null));

			assertThat(member.getFcmToken()).isEqualTo("token-existing");
			assertThat(member.getLastActiveAt()).isNotNull();
		}

		org.mockito.Mockito.verify(memberRepository, org.mockito.Mockito.never())
			.findByFcmTokenAndDeletedAtIsNull(anyString());
	}

	@Test
	void unregisterFcmToken_호출하면_토큰을_비우고_lastActiveAt을_갱신한다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-existing");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.unregisterFcmToken();

			assertThat(member.getFcmToken()).isNull();
			assertThat(member.getLastActiveAt()).isNotNull();
		}
	}

	@Test
	void unregisterFcmToken_토큰이_이미_없어도_멱등하게_동작한다() {
		MemberEntity member = memberEntity(1L);
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			notificationService.unregisterFcmToken();

			assertThat(member.getFcmToken()).isNull();
			assertThat(member.getLastActiveAt()).isNotNull();
		}
	}

	@Test
	void notifyNewStamp_수신자가_없으면_발송하지_않는다() {
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyNewStamp_notificationEnabled가_false면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(false);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyNewStamp_notificationEnabled가_null이면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyNewStamp_notificationEnabled가_true면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(true);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyNewStamp_fcmToken이_없으면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyNewStamp_발송시_FcmMessage가_명세대로_구성된다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyNewStamp(1L, "보낸사람", 10L);

		ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
		ArgumentCaptor<FcmMessage> messageCaptor = ArgumentCaptor.forClass(FcmMessage.class);
		verify(fcmSender).sendToToken(tokenCaptor.capture(), messageCaptor.capture());

		assertThat(tokenCaptor.getValue()).isEqualTo("token-a");
		FcmMessage fcmMessage = messageCaptor.getValue();
		assertThat(fcmMessage.title()).isEqualTo("보낸사람");
		assertThat(fcmMessage.body()).isEqualTo("띵동! 보낸사람님이 보낸 새 토마토가 도착했어요.");
		assertThat(fcmMessage.data()).containsEntry("type", "stamp");
		assertThat(fcmMessage.data()).containsEntry("stampId", "10");
	}

	@Test
	void notifyRottenTomato_수신자가_없으면_발송하지_않는다() {
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		notificationService.notifyRottenTomato(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyRottenTomato_notificationEnabled가_false면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(false);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyRottenTomato(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyRottenTomato_notificationEnabled가_null이면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyRottenTomato(1L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyRottenTomato_notificationEnabled가_true면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(true);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyRottenTomato(1L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyRottenTomato_fcmToken이_없으면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyRottenTomato(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifyRottenTomato_발송시_FcmMessage가_명세대로_구성된다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifyRottenTomato(1L);

		ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
		ArgumentCaptor<FcmMessage> messageCaptor = ArgumentCaptor.forClass(FcmMessage.class);
		verify(fcmSender).sendToToken(tokenCaptor.capture(), messageCaptor.capture());

		assertThat(tokenCaptor.getValue()).isEqualTo("token-a");
		FcmMessage fcmMessage = messageCaptor.getValue();
		assertThat(fcmMessage.title()).isEqualTo("Meotto");
		assertThat(fcmMessage.body()).isEqualTo("닉네임님의 토마토가 썩고 있어요!");
		assertThat(fcmMessage.data()).containsEntry("type", "home");
	}

	@Test
	void notifySendReminder_수신자가_없으면_발송하지_않는다() {
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		notificationService.notifySendReminder(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifySendReminder_notificationEnabled가_false면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(false);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifySendReminder(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifySendReminder_notificationEnabled가_null이면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifySendReminder(1L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifySendReminder_notificationEnabled가_true면_발송한다() {
		MemberEntity member = memberEntity(1L);
		member.updateNotificationEnabled(true);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifySendReminder(1L);

		verify(fcmSender).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifySendReminder_fcmToken이_없으면_발송하지_않는다() {
		MemberEntity member = memberEntity(1L);
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifySendReminder(1L);

		verify(fcmSender, never()).sendToToken(anyString(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void notifySendReminder_발송시_FcmMessage가_명세대로_구성된다() {
		MemberEntity member = memberEntity(1L);
		member.updateFcmToken("token-a");
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(member));

		notificationService.notifySendReminder(1L);

		ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
		ArgumentCaptor<FcmMessage> messageCaptor = ArgumentCaptor.forClass(FcmMessage.class);
		verify(fcmSender).sendToToken(tokenCaptor.capture(), messageCaptor.capture());

		assertThat(tokenCaptor.getValue()).isEqualTo("token-a");
		FcmMessage fcmMessage = messageCaptor.getValue();
		assertThat(fcmMessage.title()).isEqualTo("오늘도 멋토를 보내볼까요?");
		assertThat(fcmMessage.body()).isEqualTo("친구에게 오늘의 토마토를 전달해보세요.");
		assertThat(fcmMessage.data()).containsEntry("type", "home");
	}
}
