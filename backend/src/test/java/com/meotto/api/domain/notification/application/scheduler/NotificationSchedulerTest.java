package com.meotto.api.domain.notification.application.scheduler;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.notification.application.service.NotificationService;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;

@ExtendWith(MockitoExtension.class)
class NotificationSchedulerTest {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

	@InjectMocks
	private NotificationScheduler notificationScheduler;

	@Mock
	private MemberRepository memberRepository;

	@Mock
	private StampRepository stampRepository;

	@Mock
	private NotificationService notificationService;

	private MemberEntity memberInactiveForDays(Long id, long daysSinceLastActive) {
		MemberEntity entity = MemberEntity.from(Member.create("닉네임", null, OAuthProvider.KAKAO, "providerId" + id));
		ReflectionTestUtils.setField(entity, "id", id);
		LocalDateTime lastActiveAt = LocalDate.now(SEOUL_ZONE).minusDays(daysSinceLastActive).atStartOfDay();
		entity.updateLastActiveAt(lastActiveAt);
		return entity;
	}

	@Test
	void notifyRottenTomatoMembers_6일째면_발송하지_않는다() {
		MemberEntity member = memberInactiveForDays(1L, 6);
		when(memberRepository.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));

		notificationScheduler.notifyRottenTomatoMembers();

		verify(notificationService, never()).notifyRottenTomato(1L);
	}

	@Test
	void notifyRottenTomatoMembers_7일째면_발송한다() {
		MemberEntity member = memberInactiveForDays(1L, 7);
		when(memberRepository.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));

		notificationScheduler.notifyRottenTomatoMembers();

		verify(notificationService).notifyRottenTomato(1L);
	}

	@Test
	void notifyRottenTomatoMembers_8일째부터_13일째까지는_발송하지_않는다() {
		for (long days = 8; days <= 13; days++) {
			MemberEntity member = memberInactiveForDays(1L, days);
			when(memberRepository.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull())
				.thenReturn(List.of(member));

			notificationScheduler.notifyRottenTomatoMembers();

			verify(notificationService, never()).notifyRottenTomato(1L);
		}
	}

	@Test
	void notifyRottenTomatoMembers_14일째면_재발송한다() {
		MemberEntity member = memberInactiveForDays(1L, 14);
		when(memberRepository.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));

		notificationScheduler.notifyRottenTomatoMembers();

		verify(notificationService).notifyRottenTomato(1L);
	}

	@Test
	void notifyRottenTomatoMembers_21일째면_재발송한다() {
		MemberEntity member = memberInactiveForDays(1L, 21);
		when(memberRepository.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));

		notificationScheduler.notifyRottenTomatoMembers();

		verify(notificationService).notifyRottenTomato(1L);
	}

	@Test
	void notifySendReminderMembers_오늘_발신한_회원은_발송하지_않는다() {
		MemberEntity member = memberInactiveForDays(1L, 0);
		when(memberRepository.findAllByNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));
		when(stampRepository.existsBySenderIdAndCreatedAtInRange(eq(1L), any(), any())).thenReturn(true);

		notificationScheduler.notifySendReminderMembers();

		verify(notificationService, never()).notifySendReminder(anyLong());
	}

	@Test
	void notifySendReminderMembers_오늘_발신하지_않은_회원은_발송한다() {
		MemberEntity member = memberInactiveForDays(1L, 0);
		when(memberRepository.findAllByNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of(member));
		when(stampRepository.existsBySenderIdAndCreatedAtInRange(eq(1L), any(), any())).thenReturn(false);

		notificationScheduler.notifySendReminderMembers();

		verify(notificationService).notifySendReminder(1L);
	}

	@Test
	void notifySendReminderMembers_알림이_꺼진_회원은_조회_대상에서_제외된다() {
		when(memberRepository.findAllByNotificationEnabledIsNotFalseAndDeletedAtIsNull())
			.thenReturn(List.of());

		notificationScheduler.notifySendReminderMembers();

		verify(stampRepository, never()).existsBySenderIdAndCreatedAtInRange(anyLong(), any(), any());
		verify(notificationService, never()).notifySendReminder(anyLong());
	}
}
