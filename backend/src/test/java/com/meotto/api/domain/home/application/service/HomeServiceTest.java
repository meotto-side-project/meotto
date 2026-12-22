package com.meotto.api.domain.home.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.home.domain.model.GuestHomeSummary;
import com.meotto.api.domain.home.domain.model.HomeSummary;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.sharelink.domain.entity.ShareLinkEntity;
import com.meotto.api.domain.sharelink.domain.repository.ShareLinkRepository;
import com.meotto.api.domain.sharelink.exception.ShareLinkErrorCode;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.exception.BusinessException;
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

	@Mock
	private ShareLinkRepository shareLinkRepository;

	private StampEntity stampEntity(
		Long id, Long senderId, SenderType senderType, Long receiverId, LocalDateTime readAt,
		LocalDateTime createdAt) {
		StampEntity entity = new StampEntity(senderId, senderType, receiverId, "메시지", readAt);
		ReflectionTestUtils.setField(entity, "id", id);
		ReflectionTestUtils.setField(entity, "createdAt", createdAt);
		return entity;
	}

	private MemberEntity memberEntity(Long id, String nickname, Boolean boardPublic) {
		Member member = Member.create(nickname, null, OAuthProvider.KAKAO, "provider-id-" + id);
		MemberEntity entity = MemberEntity.from(
			new Member(
				null, member.nickname(), member.profileImageUrl(), member.handle(),
				member.notificationEnabled(), boardPublic, member.sentPraiseVisibility(),
				member.lastActiveAt(), member.provider(), member.providerId(), member.role(),
				member.createdAt(), member.updatedAt()));
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	private ShareLinkEntity shareLinkEntity(Long memberId, String token) {
		return new ShareLinkEntity(memberId, token);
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

	@Test
	void getGuestHome_토큰이_존재하지_않으면_SHARE_LINK_NOT_FOUND_예외() {
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("invalid-token")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> homeService.getGuestHome("invalid-token"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(ShareLinkErrorCode.SHARE_LINK_NOT_FOUND));
	}

	@Test
	void getGuestHome_받는_사람이_탈퇴했으면_SHARE_LINK_INVALID_예외() {
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> homeService.getGuestHome("token"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(ShareLinkErrorCode.SHARE_LINK_INVALID));
	}

	@Test
	void getGuestHome_받는사람_boardPublic이_false이면_회원_발신도_displayName이_null이다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		MemberEntity receiver = memberEntity(1L, "받는사람", Boolean.FALSE);
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);

		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(receiver));
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(memberStamp));

		GuestHomeSummary summary = homeService.getGuestHome("token");

		assertThat(summary.shelves().get(0).displayName()).isNull();
		verify(memberRepository, never()).findAllByIdInAndDeletedAtIsNull(any());
	}

	@Test
	void getGuestHome_받는사람_boardPublic이_true면_회원_발신_닉네임이_보인다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		MemberEntity receiver = memberEntity(1L, "받는사람", Boolean.TRUE);
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity sender = memberEntity(2L, "보낸사람", null);

		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(receiver));
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(memberStamp));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L))).thenReturn(List.of(sender));

		GuestHomeSummary summary = homeService.getGuestHome("token");

		assertThat(summary.shelves().get(0).displayName()).isEqualTo("보낸사람");
	}

	@Test
	void getGuestHome_받는사람_boardPublic이_null이면_회원_발신_닉네임이_보인다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		MemberEntity receiver = memberEntity(1L, "받는사람", null);
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity sender = memberEntity(2L, "보낸사람", null);

		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(receiver));
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(memberStamp));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L))).thenReturn(List.of(sender));

		GuestHomeSummary summary = homeService.getGuestHome("token");

		assertThat(summary.shelves().get(0).displayName()).isEqualTo("보낸사람");
	}

	@Test
	void getGuestHome_발신이_비회원이면_boardPublic이_true여도_displayName이_null이다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		MemberEntity receiver = memberEntity(1L, "받는사람", Boolean.TRUE);
		StampEntity guestStamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);

		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(receiver));
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(guestStamp));

		GuestHomeSummary summary = homeService.getGuestHome("token");

		assertThat(summary.shelves().get(0).displayName()).isNull();
	}

	@Test
	void getGuestHome_receiverNickname과_month_stampCount가_채워진다() {
		LocalDateTime createdAt = LocalDate.now(SEOUL_ZONE).atStartOfDay();
		ShareLinkEntity shareLink = shareLinkEntity(1L, "token");
		MemberEntity receiver = memberEntity(1L, "받는사람", Boolean.TRUE);
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);

		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(receiver));
		when(stampRepository.findAllByReceiverIdAndCreatedAtInRange(eq(1L), any(), any()))
			.thenReturn(List.of(stamp));

		GuestHomeSummary summary = homeService.getGuestHome("token");

		assertThat(summary.receiverNickname()).isEqualTo("받는사람");
		assertThat(summary.month()).isEqualTo(LocalDate.now(SEOUL_ZONE).getMonthValue());
		assertThat(summary.stampCount()).isEqualTo(1);
	}
}
