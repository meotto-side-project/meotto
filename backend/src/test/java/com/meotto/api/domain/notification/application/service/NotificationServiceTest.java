package com.meotto.api.domain.notification.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

	@InjectMocks
	private NotificationService notificationService;

	@Mock
	private MemberRepository memberRepository;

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
}
