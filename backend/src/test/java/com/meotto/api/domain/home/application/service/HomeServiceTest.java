package com.meotto.api.domain.home.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mockStatic;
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
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.home.domain.model.HomeSummary;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class HomeServiceTest {

	private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

	@InjectMocks
	private HomeService homeService;

	@Mock
	private StampRepository stampRepository;

	@Mock
	private MemberRepository memberRepository;

	private StampEntity stampEntity(
		Long id, Long senderId, SenderType senderType, Long receiverId, LocalDateTime readAt,
		LocalDateTime createdAt) {
		StampEntity entity = new StampEntity(senderId, senderType, receiverId, "메시지", readAt);
		ReflectionTestUtils.setField(entity, "id", id);
		ReflectionTestUtils.setField(entity, "createdAt", createdAt);
		return entity;
	}

	@Test
	void getHome_지난달_읽지않은_편지도_newLetterCount에_포함된다() {
		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(3L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.newLetterCount()).isEqualTo(3);
		}
	}

	@Test
	void getHome_이번달_범위_밖의_도장은_제외된다() {
		LocalDate today = LocalDate.now(SEOUL_ZONE);
		LocalDateTime thisMonthCreatedAt = today.withDayOfMonth(1).atStartOfDay().plusDays(1);
		LocalDateTime lastMonthCreatedAt = today.withDayOfMonth(1).atStartOfDay().minusDays(1);

		StampEntity thisMonthStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, thisMonthCreatedAt);
		StampEntity lastMonthStamp = stampEntity(2L, 2L, SenderType.MEMBER, 1L, null, lastMonthCreatedAt);
		List<StampEntity> allStamps = List.of(thisMonthStamp, lastMonthStamp);

		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenAnswer(invocation -> {
				LocalDateTime start = invocation.getArgument(1);
				LocalDateTime end = invocation.getArgument(2);
				return allStamps.stream()
					.filter(stamp -> !stamp.getCreatedAt().isBefore(start) && stamp.getCreatedAt().isBefore(end))
					.toList();
			});
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.shelves()).hasSize(1);
			assertThat(summary.shelves().get(0).id()).isEqualTo(1L);
		}
	}

	@Test
	void getHome_stampCount는_shelves_개수와_항상_같다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		StampEntity stamp1 = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);
		StampEntity stamp2 = stampEntity(2L, null, SenderType.GUEST, 1L, null, createdAt);

		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(stamp1, stamp2));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.stampCount()).isEqualTo(summary.shelves().size());
			assertThat(summary.stampCount()).isEqualTo(2);
		}
	}

	@Test
	void getHome_비회원_발신_편지는_displayName이_null이다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		StampEntity guestStamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);

		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(guestStamp));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.shelves().get(0).displayName()).isNull();
		}

		verify(memberRepository, never()).findAllByIdInAndDeletedAtIsNull(any());
	}

	@Test
	void getHome_회원_발신_편지는_발신자_닉네임이_채워진다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity sender = MemberEntity.from(
			Member.create("보낸사람", null, OAuthProvider.KAKAO, "provider-id"));
		ReflectionTestUtils.setField(sender, "id", 2L);

		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(memberStamp));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L))).thenReturn(List.of(sender));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.shelves().get(0).displayName()).isEqualTo("보낸사람");
		}
	}

	@Test
	void getHome_read_필드는_readAt_유무를_반영한다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		StampEntity readStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, createdAt.plusHours(1), createdAt);
		StampEntity unreadStamp = stampEntity(2L, 2L, SenderType.MEMBER, 1L, null, createdAt);

		when(stampRepository.countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(1L)).thenReturn(1L);
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(readStamp, unreadStamp));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L))).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			HomeSummary summary = homeService.getHome();

			assertThat(summary.shelves()).hasSize(2);
			assertThat(summary.shelves().get(0).read()).isTrue();
			assertThat(summary.shelves().get(1).read()).isFalse();
		}
	}
}
