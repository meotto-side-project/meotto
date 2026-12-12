package com.meotto.api.domain.stamp.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.sharelink.domain.entity.ShareLinkEntity;
import com.meotto.api.domain.sharelink.domain.model.ShareLink;
import com.meotto.api.domain.sharelink.domain.repository.ShareLinkRepository;
import com.meotto.api.domain.sharelink.exception.ShareLinkErrorCode;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.Stamp;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampKeywordRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.domain.stamp.exception.StampErrorCode;
import com.meotto.api.domain.stamp.presentation.request.SendStampRequest;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class StampServiceTest {

	@InjectMocks
	private StampService stampService;

	@Mock
	private StampRepository stampRepository;

	@Mock
	private StampKeywordRepository stampKeywordRepository;

	@Mock
	private FriendshipRepository friendshipRepository;

	@Mock
	private ShareLinkRepository shareLinkRepository;

	@Mock
	private MemberRepository memberRepository;

	private StampEntity savedStamp(Long senderId, SenderType senderType, Long receiverId, String message) {
		StampEntity entity = StampEntity.from(
			Stamp.create(senderId, senderType, receiverId, message, List.of()));
		ReflectionTestUtils.setField(entity, "id", 1L);
		return entity;
	}

	@Test
	void send_회원이_친구에게_보내면_MEMBER로_저장된다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Stamp stamp = stampService.send(
				new SendStampRequest(2L, null, List.of("다정해요"), "고마워"));

			assertThat(stamp.senderId()).isEqualTo(1L);
			assertThat(stamp.senderType()).isEqualTo(SenderType.MEMBER);
			assertThat(stamp.receiverId()).isEqualTo(2L);
			verify(stampKeywordRepository, times(1)).save(any());
		}
	}

	@Test
	void send_친구관계가_아니면_FRIEND_NOT_FOUND_예외() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(false);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> stampService.send(
				new SendStampRequest(2L, null, List.of("다정해요"), null)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(StampErrorCode.FRIEND_NOT_FOUND));

			verify(stampRepository, never()).save(any());
		}
	}

	@Test
	void send_비회원이_공유링크로_보내면_GUEST로_저장된다() {
		ShareLinkEntity shareLink = ShareLinkEntity.from(ShareLink.create(2L, "token"));
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		MemberEntity receiver = MemberEntity.from(
			Member.create("받는사람", null, OAuthProvider.KAKAO, "provider-id"));
		ReflectionTestUtils.setField(receiver, "id", 2L);
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(receiver));
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(null, SenderType.GUEST, 2L, "고마워"));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(null);

			Stamp stamp = stampService.send(
				new SendStampRequest(null, "token", List.of(), "고마워"));

			assertThat(stamp.senderId()).isNull();
			assertThat(stamp.senderType()).isEqualTo(SenderType.GUEST);
			assertThat(stamp.receiverId()).isEqualTo(2L);
			verify(friendshipRepository, never())
				.existsByMemberIdAndFriendIdAndDeletedAtIsNull(any(), any());
		}
	}

	@Test
	void send_공유링크가_존재하지않으면_SHARE_LINK_NOT_FOUND_예외() {
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("unknown")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(null, "unknown", List.of("다정해요"), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(ShareLinkErrorCode.SHARE_LINK_NOT_FOUND));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_공유링크_소유_회원이_탈퇴했으면_SHARE_LINK_INVALID_예외() {
		ShareLinkEntity shareLink = ShareLinkEntity.from(ShareLink.create(2L, "token"));
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(null, "token", List.of("다정해요"), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(ShareLinkErrorCode.SHARE_LINK_INVALID));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_receiverId와_shareLinkToken이_둘다_없으면_INVALID_SENDER_CONTEXT_예외() {
		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(null, null, List.of("다정해요"), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.INVALID_SENDER_CONTEXT));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_receiverId와_shareLinkToken이_둘다_있으면_INVALID_SENDER_CONTEXT_예외() {
		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(2L, "token", List.of("다정해요"), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.INVALID_SENDER_CONTEXT));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_고정10종에_없는_키워드면_INVALID_KEYWORD_예외() {
		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(2L, null, List.of("다정해요", "없는키워드"), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.INVALID_KEYWORD));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_키워드와_메시지가_모두_없으면_EMPTY_CONTENT_예외() {
		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(2L, null, List.of(), null)))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.EMPTY_CONTENT));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_메시지가_공백만_있고_키워드도_없으면_EMPTY_CONTENT_예외() {
		assertThatThrownBy(() -> stampService.send(
			new SendStampRequest(2L, null, List.of(), "   ")))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.EMPTY_CONTENT));

		verify(stampRepository, never()).save(any());
	}

	@Test
	void send_키워드가_있으면_메시지가_없어도_저장된다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, null));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Stamp stamp = stampService.send(
				new SendStampRequest(2L, null, List.of("다정해요"), null));

			assertThat(stamp.message()).isNull();
		}
	}

	@Test
	void send_메시지_앞뒤_공백은_trim되어_저장된다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			stampService.send(new SendStampRequest(2L, null, List.of("다정해요"), "  고마워  "));

			ArgumentCaptor<StampEntity> captor = ArgumentCaptor.forClass(StampEntity.class);
			verify(stampRepository).save(captor.capture());
			assertThat(captor.getValue().getMessage()).isEqualTo("고마워");
		}
	}
}
