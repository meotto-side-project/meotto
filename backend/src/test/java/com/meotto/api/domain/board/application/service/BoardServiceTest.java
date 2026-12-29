package com.meotto.api.domain.board.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.board.domain.model.BoardStampItem;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.common.response.PageResponse;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class BoardServiceTest {

	@InjectMocks
	private BoardService boardService;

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

	private MemberEntity memberEntity(Long id, String nickname) {
		MemberEntity entity = MemberEntity
			.from(Member.create(nickname, null, OAuthProvider.KAKAO, "provider-id-" + id));
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	@Test
	void getMyStamps_receiverId로만_필터링한다() {
		LocalDateTime createdAt = LocalDateTime.now();
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);

		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of(stamp)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			boardService.getMyStamps(0, 15);

			verify(stampRepository).findAllByReceiverIdAndDeletedAtIsNull(eq(1L), any(Pageable.class));
		}
	}

	@Test
	void getMyStamps_page와_size를_그대로_Pageable에_전달한다() {
		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of()));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			PageResponse<BoardStampItem> result = boardService.getMyStamps(2, 10);

			ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
			verify(stampRepository).findAllByReceiverIdAndDeletedAtIsNull(eq(1L), captor.capture());

			assertThat(captor.getValue().getPageNumber()).isEqualTo(2);
			assertThat(captor.getValue().getPageSize()).isEqualTo(10);
			assertThat(result.getPage()).isEqualTo(2);
			assertThat(result.getSize()).isEqualTo(10);
		}
	}

	@Test
	void getMyStamps_readAt이_있으면_read가_true다() {
		LocalDateTime createdAt = LocalDateTime.now();
		StampEntity readStamp = stampEntity(1L, null, SenderType.GUEST, 1L, LocalDateTime.now(), createdAt);
		StampEntity unreadStamp = stampEntity(2L, null, SenderType.GUEST, 1L, null, createdAt);

		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of(readStamp, unreadStamp)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			PageResponse<BoardStampItem> result = boardService.getMyStamps(0, 15);

			assertThat(result.getContent().get(0).read()).isTrue();
			assertThat(result.getContent().get(1).read()).isFalse();
		}
	}

	@Test
	void getMyStamps_비회원_발신이면_senderNickname이_null이다() {
		LocalDateTime createdAt = LocalDateTime.now();
		StampEntity guestStamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, createdAt);

		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of(guestStamp)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			PageResponse<BoardStampItem> result = boardService.getMyStamps(0, 15);

			assertThat(result.getContent().get(0).senderNickname()).isNull();
		}
	}

	@Test
	void getMyStamps_발신자가_탈퇴했으면_senderNickname이_null이다() {
		LocalDateTime createdAt = LocalDateTime.now();
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);

		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of(memberStamp)));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			PageResponse<BoardStampItem> result = boardService.getMyStamps(0, 15);

			assertThat(result.getContent().get(0).senderNickname()).isNull();
		}
	}

	@Test
	void getMyStamps_회원_발신이면_senderNickname이_채워진다() {
		LocalDateTime createdAt = LocalDateTime.now();
		StampEntity memberStamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity sender = memberEntity(2L, "보낸사람");

		when(stampRepository.findAllByReceiverIdAndDeletedAtIsNull(anyLong(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(List.of(memberStamp)));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of(sender));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			PageResponse<BoardStampItem> result = boardService.getMyStamps(0, 15);

			assertThat(result.getContent().get(0).senderNickname()).isEqualTo("보낸사람");
		}
	}
}
