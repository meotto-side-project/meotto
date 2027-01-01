package com.meotto.api.domain.notification.application.scheduler;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.notification.application.service.NotificationService;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class NotificationScheduler {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");
	private static final long ROTTEN_TOMATO_NOTIFICATION_INTERVAL_DAYS = 7L;

	private final MemberRepository memberRepository;
	private final StampRepository stampRepository;
	private final NotificationService notificationService;

	@Scheduled(cron = "0 0 3 * * *", zone = "Asia/Seoul")
	public void notifyRottenTomatoMembers() {
		LocalDate today = LocalDate.now(SEOUL_ZONE);
		List<MemberEntity> candidates = memberRepository
			.findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull();

		for (MemberEntity member : candidates) {
			long daysSinceLastActive = ChronoUnit.DAYS.between(member.getLastActiveAt().toLocalDate(), today);
			if (isRottenTomatoNotificationDay(daysSinceLastActive)) {
				notificationService.notifyRottenTomato(member.getId());
			}
		}
	}

	@Scheduled(cron = "0 0 20 * * *", zone = "Asia/Seoul")
	public void notifySendReminderMembers() {
		LocalDate today = LocalDate.now(SEOUL_ZONE);
		LocalDateTime todayStart = today.atStartOfDay();
		LocalDateTime tomorrowStart = todayStart.plusDays(1);
		List<MemberEntity> candidates = memberRepository
			.findAllByNotificationEnabledIsNotFalseAndDeletedAtIsNull();

		for (MemberEntity member : candidates) {
			boolean sentToday = stampRepository
				.existsBySenderIdAndCreatedAtInRange(member.getId(), todayStart, tomorrowStart);
			if (!sentToday) {
				notificationService.notifySendReminder(member.getId());
			}
		}
	}

	private boolean isRottenTomatoNotificationDay(long daysSinceLastActive) {
		return daysSinceLastActive >= ROTTEN_TOMATO_NOTIFICATION_INTERVAL_DAYS
			&& (daysSinceLastActive - ROTTEN_TOMATO_NOTIFICATION_INTERVAL_DAYS)
				% ROTTEN_TOMATO_NOTIFICATION_INTERVAL_DAYS == 0;
	}
}
