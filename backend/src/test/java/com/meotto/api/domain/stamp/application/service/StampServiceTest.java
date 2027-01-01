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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.notification.domain.event.StampReceivedEvent;
import com.meotto.api.domain.sharelink.domain.entity.ShareLinkEntity;
import com.meotto.api.domain.sharelink.domain.model.ShareLink;
import com.meotto.api.domain.sharelink.domain.repository.ShareLinkRepository;
import com.meotto.api.domain.sharelink.exception.ShareLinkErrorCode;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.Stamp;
import com.meotto.api.domain.stamp.domain.model.StampDetail;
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

	@Mock
	private ApplicationEventPublisher applicationEventPublisher;

	private MemberEntity memberEntity(Long id, String nickname) {
		MemberEntity entity = MemberEntity.from(
			Member.create(nickname, null, OAuthProvider.KAKAO, "provider-id" + id));
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	private StampEntity savedStamp(Long senderId, SenderType senderType, Long receiverId, String message) {
		return savedStamp(senderId, senderType, receiverId, message, null);
	}

	private StampEntity savedStamp(
		Long senderId, SenderType senderType, Long receiverId, String message, String viewKey) {
		StampEntity entity = StampEntity.from(
			Stamp.create(senderId, senderType, receiverId, message, List.of(), viewKey));
		ReflectionTestUtils.setField(entity, "id", 1L);
		return entity;
	}

	@Test
	void send_회원이_친구에게_보내면_MEMBER로_저장된다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L))
			.thenReturn(Optional.of(memberEntity(1L, "보낸사람")));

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
	void send_성공하면_회원_발신자_닉네임으로_StampReceivedEvent를_발행한다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L))
			.thenReturn(Optional.of(memberEntity(1L, "보낸사람")));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			stampService.send(new SendStampRequest(2L, null, List.of("다정해요"), "고마워"));

			ArgumentCaptor<StampReceivedEvent> captor = ArgumentCaptor.forClass(StampReceivedEvent.class);
			verify(applicationEventPublisher).publishEvent(captor.capture());
			assertThat(captor.getValue().receiverId()).isEqualTo(2L);
			assertThat(captor.getValue().senderDisplayName()).isEqualTo("보낸사람");
			assertThat(captor.getValue().stampId()).isEqualTo(1L);
		}
	}

	@Test
	void send_비회원_발신이면_StampReceivedEvent의_표시명이_누군가다() {
		ShareLinkEntity shareLink = ShareLinkEntity.from(ShareLink.create(2L, "token"));
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(memberEntity(2L, "받는사람")));
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(null, SenderType.GUEST, 2L, "고마워"));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(null);

			stampService.send(new SendStampRequest(null, "token", List.of(), "고마워"));

			ArgumentCaptor<StampReceivedEvent> captor = ArgumentCaptor.forClass(StampReceivedEvent.class);
			verify(applicationEventPublisher).publishEvent(captor.capture());
			assertThat(captor.getValue().receiverId()).isEqualTo(2L);
			assertThat(captor.getValue().senderDisplayName()).isEqualTo("누군가");
			assertThat(captor.getValue().stampId()).isEqualTo(1L);
		}
	}

	@Test
	void send_예외로_롤백되면_StampReceivedEvent가_발행되지_않는다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(false);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> stampService.send(
				new SendStampRequest(2L, null, List.of("다정해요"), null)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(StampErrorCode.FRIEND_NOT_FOUND));

			verify(applicationEventPublisher, never()).publishEvent(any());
		}
	}

	@Test
	void send_발신_회원을_찾을_수_없어도_도장_저장은_성공하고_알림만_스킵한다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Stamp result = stampService.send(new SendStampRequest(2L, null, List.of("다정해요"), "고마워"));

			assertThat(result).isNotNull();
			verify(applicationEventPublisher, never()).publishEvent(any());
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
		when(memberRepository.findByIdAndDeletedAtIsNull(1L))
			.thenReturn(Optional.of(memberEntity(1L, "보낸사람")));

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
		when(memberRepository.findByIdAndDeletedAtIsNull(1L))
			.thenReturn(Optional.of(memberEntity(1L, "보낸사람")));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			stampService.send(new SendStampRequest(2L, null, List.of("다정해요"), "  고마워  "));

			ArgumentCaptor<StampEntity> captor = ArgumentCaptor.forClass(StampEntity.class);
			verify(stampRepository).save(captor.capture());
			assertThat(captor.getValue().getMessage()).isEqualTo("고마워");
		}
	}

	@Test
	void send_비회원_전송이면_viewKey가_발급되어_저장된다() {
		ShareLinkEntity shareLink = ShareLinkEntity.from(ShareLink.create(2L, "token"));
		when(shareLinkRepository.findByTokenAndDeletedAtIsNull("token")).thenReturn(Optional.of(shareLink));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(memberEntity(2L, "받는사람")));
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(null, SenderType.GUEST, 2L, "고마워"));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(null);

			stampService.send(new SendStampRequest(null, "token", List.of(), "고마워"));

			ArgumentCaptor<StampEntity> captor = ArgumentCaptor.forClass(StampEntity.class);
			verify(stampRepository).save(captor.capture());
			assertThat(captor.getValue().getViewKey()).isNotBlank();
		}
	}

	@Test
	void send_회원_전송이면_viewKey가_저장되지_않는다() {
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);
		when(stampRepository.save(any(StampEntity.class)))
			.thenReturn(savedStamp(1L, SenderType.MEMBER, 2L, "고마워"));
		when(memberRepository.findByIdAndDeletedAtIsNull(1L))
			.thenReturn(Optional.of(memberEntity(1L, "보낸사람")));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			stampService.send(new SendStampRequest(2L, null, List.of("다정해요"), "고마워"));

			ArgumentCaptor<StampEntity> captor = ArgumentCaptor.forClass(StampEntity.class);
			verify(stampRepository).save(captor.capture());
			assertThat(captor.getValue().getViewKey()).isNull();
		}
	}

	@Test
	void getDetail_회원_본인이_조회하면_성공한다() {
		StampEntity stamp = savedStamp(1L, SenderType.MEMBER, 2L, "고마워");
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(1L)).thenReturn(List.of());
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(memberEntity(2L, "받는사람")));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			StampDetail detail = stampService.getDetail(1L, null);

			assertThat(detail.id()).isEqualTo(1L);
			assertThat(detail.receiverNickname()).isEqualTo("받는사람");
			assertThat(detail.message()).isEqualTo("고마워");
		}
	}

	@Test
	void getDetail_회원이_본인것이_아니면_STAMP_NOT_FOUND_예외() {
		StampEntity stamp = savedStamp(1L, SenderType.MEMBER, 2L, "고마워");
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(stamp));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(999L);

			assertThatThrownBy(() -> stampService.getDetail(1L, null))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(StampErrorCode.STAMP_NOT_FOUND));
		}
	}

	@Test
	void getDetail_비회원이_viewKey로_조회하면_성공한다() {
		StampEntity stamp = savedStamp(null, SenderType.GUEST, 2L, "고마워", "key-123");
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(1L)).thenReturn(List.of());
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(memberEntity(2L, "받는사람")));

		StampDetail detail = stampService.getDetail(1L, "key-123");

		assertThat(detail.receiverNickname()).isEqualTo("받는사람");
	}

	@Test
	void getDetail_비회원이_viewKey가_틀리면_STAMP_NOT_FOUND_예외() {
		StampEntity stamp = savedStamp(null, SenderType.GUEST, 2L, "고마워", "key-123");
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(stamp));

		assertThatThrownBy(() -> stampService.getDetail(1L, "wrong-key"))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.STAMP_NOT_FOUND));
	}

	@Test
	void getDetail_존재하지_않으면_STAMP_NOT_FOUND_예외() {
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> stampService.getDetail(1L, null))
			.isInstanceOf(BusinessException.class)
			.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
				.isEqualTo(StampErrorCode.STAMP_NOT_FOUND));
	}

	@Test
	void getDetail_받는사람이_탈퇴했으면_고정문구를_반환한다() {
		StampEntity stamp = savedStamp(1L, SenderType.MEMBER, 2L, "고마워");
		when(stampRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(1L)).thenReturn(List.of());
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			StampDetail detail = stampService.getDetail(1L, null);

			assertThat(detail.receiverNickname()).isEqualTo("탈퇴한 회원");
		}
	}
}
