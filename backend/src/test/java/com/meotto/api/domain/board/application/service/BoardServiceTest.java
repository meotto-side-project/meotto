package com.meotto.api.domain.board.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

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

import com.meotto.api.domain.board.domain.model.BoardStampDetail;
import com.meotto.api.domain.board.domain.model.BoardStampItem;
import com.meotto.api.domain.board.domain.model.FriendExchangeItem;
import com.meotto.api.domain.board.domain.model.TopKeywordItem;
import com.meotto.api.domain.board.exception.BoardErrorCode;
import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;
import com.meotto.api.domain.friend.domain.model.Friend;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.domain.stamp.domain.entity.StampEntity;
import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;
import com.meotto.api.domain.stamp.domain.model.enums.SenderType;
import com.meotto.api.domain.stamp.domain.repository.KeywordCountProjection;
import com.meotto.api.domain.stamp.domain.repository.StampKeywordRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.common.response.PageResponse;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class BoardServiceTest {

	@InjectMocks
	private BoardService boardService;

	@Mock
	private StampRepository stampRepository;

	@Mock
	private StampKeywordRepository stampKeywordRepository;

	@Mock
	private MemberRepository memberRepository;

	@Mock
	private FriendshipRepository friendshipRepository;

	private StampEntity stampEntity(
		Long id, Long senderId, SenderType senderType, Long receiverId, LocalDateTime readAt,
		LocalDateTime createdAt) {
		StampEntity entity = new StampEntity(senderId, senderType, receiverId, "메시지", null, readAt);
		ReflectionTestUtils.setField(entity, "id", id);
		ReflectionTestUtils.setField(entity, "createdAt", createdAt);
		return entity;
	}

	private MemberEntity memberEntity(Long id, String nickname) {
		return memberEntity(id, nickname, null);
	}

	private MemberEntity memberEntity(Long id, String nickname, String profileImageUrl) {
		MemberEntity entity = MemberEntity
			.from(Member.create(nickname, profileImageUrl, OAuthProvider.KAKAO, "provider-id-" + id));
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	private FriendshipEntity friendshipEntity(Long id, Long memberId, Long friendId, LocalDateTime createdAt) {
		FriendshipEntity entity = FriendshipEntity.from(Friend.create(memberId, friendId));
		ReflectionTestUtils.setField(entity, "id", id);
		ReflectionTestUtils.setField(entity, "createdAt", createdAt);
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

	private record TestKeywordCount(String keyword, Long count) implements KeywordCountProjection {

		@Override
		public String getKeyword() {
			return keyword;
		}

		@Override
		public Long getCount() {
			return count;
		}
	}

	@Test
	void getTopKeywords_count_내림차순으로_정렬한다() {
		when(stampKeywordRepository.countByReceiverIdGroupByKeyword(anyLong())).thenReturn(List.of(
			new TestKeywordCount("재미있어요", 3L),
			new TestKeywordCount("다정해요", 5L)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<TopKeywordItem> result = boardService.getTopKeywords(5);

			assertThat(result).extracting(TopKeywordItem::keyword).containsExactly("다정해요", "재미있어요");
		}
	}

	@Test
	void getTopKeywords_count가_같으면_키워드_정의_순서로_정렬한다() {
		when(stampKeywordRepository.countByReceiverIdGroupByKeyword(anyLong())).thenReturn(List.of(
			new TestKeywordCount("재미있어요", 2L),
			new TestKeywordCount("다정해요", 2L)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<TopKeywordItem> result = boardService.getTopKeywords(5);

			assertThat(result).extracting(TopKeywordItem::keyword).containsExactly("다정해요", "재미있어요");
		}
	}

	@Test
	void getTopKeywords_limit만큼만_반환한다() {
		when(stampKeywordRepository.countByReceiverIdGroupByKeyword(anyLong())).thenReturn(List.of(
			new TestKeywordCount("다정해요", 5L),
			new TestKeywordCount("재미있어요", 4L),
			new TestKeywordCount("믿음직해요", 3L)));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<TopKeywordItem> result = boardService.getTopKeywords(2);

			assertThat(result).hasSize(2);
			assertThat(result).extracting(TopKeywordItem::keyword).containsExactly("다정해요", "재미있어요");
		}
	}

	@Test
	void getStampDetail_존재하지_않거나_내가_받은_도장이_아니면_STAMP_NOT_FOUND를_던진다() {
		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> boardService.getStampDetail(1L))
				.isInstanceOf(BusinessException.class)
				.satisfies(ex -> assertThat(((BusinessException)ex).getErrorCode())
					.isEqualTo(BoardErrorCode.STAMP_NOT_FOUND));
		}
	}

	@Test
	void getStampDetail_receiverId로_소유자를_확인한다() {
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, LocalDateTime.now());

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			boardService.getStampDetail(1L);

			verify(stampRepository).findByIdAndReceiverIdAndDeletedAtIsNull(eq(1L), eq(1L));
		}
	}

	@Test
	void getStampDetail_비회원_발신이면_senderNickname이_null이다() {
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, LocalDateTime.now());

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.senderNickname()).isNull();
		}
	}

	@Test
	void getStampDetail_발신자가_탈퇴했으면_senderNickname이_null이다() {
		StampEntity stamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, LocalDateTime.now());

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong())).thenReturn(List.of());
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.senderNickname()).isNull();
		}
	}

	@Test
	void getStampDetail_회원_발신이면_senderNickname이_채워진다() {
		StampEntity stamp = stampEntity(1L, 2L, SenderType.MEMBER, 1L, null, LocalDateTime.now());
		MemberEntity sender = memberEntity(2L, "보낸사람");

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong())).thenReturn(List.of());
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of(sender));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.senderNickname()).isEqualTo("보낸사람");
		}
	}

	@Test
	void getStampDetail_키워드가_없으면_빈_배열을_반환한다() {
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, LocalDateTime.now());

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.keywords()).isEmpty();
		}
	}

	@Test
	void getStampDetail_키워드가_있으면_전부_포함한다() {
		StampEntity stamp = stampEntity(1L, null, SenderType.GUEST, 1L, null, LocalDateTime.now());
		StampKeywordEntity keyword1 = StampKeywordEntity.of(1L, "다정한");
		StampKeywordEntity keyword2 = StampKeywordEntity.of(1L, "성실한");

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong()))
			.thenReturn(List.of(keyword1, keyword2));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.keywords()).containsExactly("다정한", "성실한");
		}
	}

	@Test
	void getStampDetail_메시지가_없으면_null을_반환한다() {
		StampEntity stamp = new StampEntity(null, SenderType.GUEST, 1L, null, null, null);
		ReflectionTestUtils.setField(stamp, "id", 1L);
		ReflectionTestUtils.setField(stamp, "createdAt", LocalDateTime.now());

		when(stampRepository.findByIdAndReceiverIdAndDeletedAtIsNull(anyLong(), anyLong()))
			.thenReturn(Optional.of(stamp));
		when(stampKeywordRepository.findAllByStampIdAndDeletedAtIsNull(anyLong()))
			.thenReturn(List.of(StampKeywordEntity.of(1L, "다정한")));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			BoardStampDetail result = boardService.getStampDetail(1L);

			assertThat(result.message()).isNull();
		}
	}

	@Test
	void getMyFriendExchanges_친구가_없으면_빈_리스트를_반환한다() {
		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result).isEmpty();
		}
	}

	@Test
	void getMyFriendExchanges_보낸것과_받은것을_합산한다() {
		LocalDateTime createdAt = LocalDateTime.now();
		FriendshipEntity friendship = friendshipEntity(1L, 1L, 2L, createdAt);
		StampEntity sent = stampEntity(1L, 1L, SenderType.MEMBER, 2L, null, createdAt);
		StampEntity received = stampEntity(2L, 2L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity friend = memberEntity(2L, "친구");

		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of(friendship));
		when(stampRepository.findAllExchangedWithFriends(anyLong(), any())).thenReturn(List.of(sent, received));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of(friend));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result).hasSize(1);
			assertThat(result.get(0).exchangeCount()).isEqualTo(2L);
		}
	}

	@Test
	void getMyFriendExchanges_exchangeCount_내림차순으로_정렬한다() {
		LocalDateTime createdAt = LocalDateTime.now();
		FriendshipEntity friendshipA = friendshipEntity(1L, 1L, 2L, createdAt);
		FriendshipEntity friendshipB = friendshipEntity(2L, 1L, 3L, createdAt.minusDays(1));
		StampEntity stampWithA = stampEntity(1L, 1L, SenderType.MEMBER, 2L, null, createdAt);
		StampEntity stampWithB1 = stampEntity(2L, 1L, SenderType.MEMBER, 3L, null, createdAt);
		StampEntity stampWithB2 = stampEntity(3L, 3L, SenderType.MEMBER, 1L, null, createdAt);
		MemberEntity friendA = memberEntity(2L, "친구A");
		MemberEntity friendB = memberEntity(3L, "친구B");

		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of(friendshipA, friendshipB));
		when(stampRepository.findAllExchangedWithFriends(anyLong(), any()))
			.thenReturn(List.of(stampWithA, stampWithB1, stampWithB2));
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of(friendA, friendB));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result).hasSize(2);
			assertThat(result.get(0).friendId()).isEqualTo(3L);
			assertThat(result.get(0).exchangeCount()).isEqualTo(2L);
			assertThat(result.get(1).friendId()).isEqualTo(2L);
			assertThat(result.get(1).exchangeCount()).isEqualTo(1L);
		}
	}

	@Test
	void getMyFriendExchanges_동률이면_friendship_생성시각_내림차순이다() {
		LocalDateTime older = LocalDateTime.now().minusDays(2);
		LocalDateTime newer = LocalDateTime.now();
		FriendshipEntity friendshipNewer = friendshipEntity(1L, 1L, 3L, newer);
		FriendshipEntity friendshipOlder = friendshipEntity(2L, 1L, 2L, older);
		MemberEntity friendOlder = memberEntity(2L, "오래된친구");
		MemberEntity friendNewer = memberEntity(3L, "최근친구");

		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of(friendshipNewer, friendshipOlder));
		when(stampRepository.findAllExchangedWithFriends(anyLong(), any())).thenReturn(List.of());
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any()))
			.thenReturn(List.of(friendOlder, friendNewer));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result).hasSize(2);
			assertThat(result.get(0).friendId()).isEqualTo(3L);
			assertThat(result.get(1).friendId()).isEqualTo(2L);
		}
	}

	@Test
	void getMyFriendExchanges_탈퇴한_친구는_결과에서_제외된다() {
		LocalDateTime createdAt = LocalDateTime.now();
		FriendshipEntity friendship = friendshipEntity(1L, 1L, 2L, createdAt);

		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of(friendship));
		when(stampRepository.findAllExchangedWithFriends(anyLong(), any())).thenReturn(List.of());
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result).isEmpty();
		}
	}

	@Test
	void getMyFriendExchanges_profileImageUrl이_포함된다() {
		LocalDateTime createdAt = LocalDateTime.now();
		FriendshipEntity friendship = friendshipEntity(1L, 1L, 2L, createdAt);
		MemberEntity friend = memberEntity(2L, "친구", "https://example.com/profile.png");

		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(anyLong()))
			.thenReturn(List.of(friendship));
		when(stampRepository.findAllExchangedWithFriends(anyLong(), any())).thenReturn(List.of());
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(any())).thenReturn(List.of(friend));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendExchangeItem> result = boardService.getMyFriendExchanges();

			assertThat(result.get(0).profileImageUrl()).isEqualTo("https://example.com/profile.png");
		}
	}
}
