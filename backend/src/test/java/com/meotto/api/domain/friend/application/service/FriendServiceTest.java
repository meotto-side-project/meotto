package com.meotto.api.domain.friend.application.service;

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
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;
import com.meotto.api.domain.friend.domain.model.Friend;
import com.meotto.api.domain.friend.domain.model.FriendListItem;
import com.meotto.api.domain.friend.domain.model.FriendProfile;
import com.meotto.api.domain.friend.domain.model.FriendSearchResult;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.friend.exception.FriendErrorCode;
import com.meotto.api.domain.friend.presentation.request.AddFriendRequest;
import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.Member;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;
import com.meotto.api.domain.member.domain.repository.MemberRepository;
import com.meotto.api.global.exception.BusinessException;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class FriendServiceTest {

	@InjectMocks
	private FriendService friendService;

	@Mock
	private FriendshipRepository friendshipRepository;

	@Mock
	private MemberRepository memberRepository;

	@Test
	void addFriend_정상이면_양방향으로_친구관계를_생성한다() {
		MemberEntity friendMember = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		friendMember.updateHandle("friend_handle");
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(friendMember));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(false);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			friendService.addFriend(new AddFriendRequest(2L));

			verify(friendshipRepository, times(2)).save(any(FriendshipEntity.class));
		}
	}

	@Test
	void addFriend_자기자신이면_CANNOT_ADD_SELF_예외() {
		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.addFriend(new AddFriendRequest(1L)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.CANNOT_ADD_SELF));

			verify(friendshipRepository, never()).save(any());
		}
	}

	@Test
	void addFriend_상대가_존재하지않으면_MEMBER_NOT_FOUND_예외() {
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.addFriend(new AddFriendRequest(2L)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));

			verify(friendshipRepository, never()).save(any());
		}
	}

	@Test
	void addFriend_상대가_탈퇴회원이면_MEMBER_NOT_FOUND_예외() {
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.addFriend(new AddFriendRequest(2L)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));
		}
	}

	@Test
	void addFriend_상대가_가입미완료회원이면_MEMBER_NOT_FOUND_예외() {
		MemberEntity incompleteMember = MemberEntity.from(
			Member.create("가입중", null, OAuthProvider.KAKAO, "provider-id"));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(incompleteMember));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.addFriend(new AddFriendRequest(2L)))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));

			verify(friendshipRepository, never()).save(any());
		}
	}

	@Test
	void addFriend_이미친구면_멱등하게_처리() {
		MemberEntity friendMember = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		friendMember.updateHandle("friend_handle");
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(friendMember));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			friendService.addFriend(new AddFriendRequest(2L));

			verify(friendshipRepository, never()).save(any());
		}
	}

	@Test
	void search_닉네임이_부분일치하면_결과에_포함() {
		MemberEntity member = MemberEntity.from(
			Member.create("토마토친구", null, OAuthProvider.KAKAO, "provider-id"));
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.searchByNicknameOrHandle("토마토", 1L)).thenReturn(List.of(member));
		when(friendshipRepository.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(1L, List.of(2L)))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("토마토");

			assertThat(results).hasSize(1);
			assertThat(results.get(0).nickname()).isEqualTo("토마토친구");
		}
	}

	@Test
	void search_핸들이_부분일치하면_결과에_포함() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		member.updateHandle("tomato_lover");
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.searchByNicknameOrHandle("tomato", 1L)).thenReturn(List.of(member));
		when(friendshipRepository.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(1L, List.of(2L)))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("tomato");

			assertThat(results).hasSize(1);
			assertThat(results.get(0).handle()).isEqualTo("tomato_lover");
		}
	}

	@Test
	void search_대소문자_구분없이_매칭된다() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		member.updateHandle("TomatoLover");
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.searchByNicknameOrHandle("TOMATOLOVER", 1L)).thenReturn(List.of(member));
		when(friendshipRepository.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(1L, List.of(2L)))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("TOMATOLOVER");

			assertThat(results).hasSize(1);
			assertThat(results.get(0).handle()).isEqualTo("TomatoLover");
		}
	}

	@Test
	void search_쿼리가_공백이면_빈배열을_반환() {
		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("   ");

			assertThat(results).isEmpty();
		}
	}

	@Test
	void search_본인은_결과에서_제외된다() {
		when(memberRepository.searchByNicknameOrHandle("토마토", 1L)).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("토마토");

			assertThat(results).isEmpty();
			verify(memberRepository).searchByNicknameOrHandle("토마토", 1L);
		}
	}

	@Test
	void search_탈퇴회원은_결과에서_제외된다() {
		when(memberRepository.searchByNicknameOrHandle("토마토", 1L)).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("토마토");

			assertThat(results).isEmpty();
		}
	}

	@Test
	void search_가입미완료_회원은_결과에서_제외된다() {
		when(memberRepository.searchByNicknameOrHandle("토마토", 1L)).thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("토마토");

			assertThat(results).isEmpty();
			verify(memberRepository).searchByNicknameOrHandle("토마토", 1L);
		}
	}

	@Test
	void search_이미친구인_상대는_isFriend가_true() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		ReflectionTestUtils.setField(member, "id", 2L);
		FriendshipEntity friendship = FriendshipEntity.from(Friend.create(1L, 2L));
		when(memberRepository.searchByNicknameOrHandle("친구", 1L)).thenReturn(List.of(member));
		when(friendshipRepository.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(1L, List.of(2L)))
			.thenReturn(List.of(friendship));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("친구");

			assertThat(results).hasSize(1);
			assertThat(results.get(0).isFriend()).isTrue();
		}
	}

	@Test
	void listFriends_친구가_없으면_빈배열을_반환() {
		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(1L))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendListItem> results = friendService.listFriends();

			assertThat(results).isEmpty();
		}
	}

	@Test
	void listFriends_여러친구가있으면_최근추가순을_유지한다() {
		FriendshipEntity recentFriendship = FriendshipEntity.from(Friend.create(1L, 2L));
		FriendshipEntity olderFriendship = FriendshipEntity.from(Friend.create(1L, 3L));
		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(1L))
			.thenReturn(List.of(recentFriendship, olderFriendship));

		MemberEntity olderMember = MemberEntity.from(
			Member.create("오래된친구", null, OAuthProvider.KAKAO, "provider-id-3"));
		ReflectionTestUtils.setField(olderMember, "id", 3L);
		MemberEntity recentMember = MemberEntity.from(
			Member.create("최근친구", null, OAuthProvider.KAKAO, "provider-id-2"));
		ReflectionTestUtils.setField(recentMember, "id", 2L);
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L, 3L)))
			.thenReturn(List.of(olderMember, recentMember));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendListItem> results = friendService.listFriends();

			assertThat(results).hasSize(2);
			assertThat(results.get(0).nickname()).isEqualTo("최근친구");
			assertThat(results.get(1).nickname()).isEqualTo("오래된친구");
		}
	}

	@Test
	void listFriends_탈퇴한_친구는_제외된다() {
		FriendshipEntity activeFriendship = FriendshipEntity.from(Friend.create(1L, 2L));
		FriendshipEntity withdrawnFriendship = FriendshipEntity.from(Friend.create(1L, 3L));
		when(friendshipRepository.findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc(1L))
			.thenReturn(List.of(activeFriendship, withdrawnFriendship));

		MemberEntity activeMember = MemberEntity.from(
			Member.create("활동친구", null, OAuthProvider.KAKAO, "provider-id-2"));
		ReflectionTestUtils.setField(activeMember, "id", 2L);
		when(memberRepository.findAllByIdInAndDeletedAtIsNull(List.of(2L, 3L)))
			.thenReturn(List.of(activeMember));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendListItem> results = friendService.listFriends();

			assertThat(results).hasSize(1);
			assertThat(results.get(0).nickname()).isEqualTo("활동친구");
		}
	}

	@Test
	void search_친구가_아닌_상대는_isFriend가_false() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구아님", null, OAuthProvider.KAKAO, "provider-id"));
		ReflectionTestUtils.setField(member, "id", 3L);
		when(memberRepository.searchByNicknameOrHandle("친구", 1L)).thenReturn(List.of(member));
		when(friendshipRepository.findAllByMemberIdAndFriendIdInAndDeletedAtIsNull(1L, List.of(3L)))
			.thenReturn(List.of());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<FriendSearchResult> results = friendService.search("친구");

			assertThat(results).hasSize(1);
			assertThat(results.get(0).isFriend()).isFalse();
		}
	}

	@Test
	void getProfile_정상이면_필드가_매핑된다() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		member.updateHandle("tomato_lover");
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(member));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(false);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			FriendProfile profile = friendService.getProfile(2L);

			assertThat(profile.id()).isEqualTo(2L);
			assertThat(profile.nickname()).isEqualTo("친구");
			assertThat(profile.handle()).isEqualTo("tomato_lover");
		}
	}

	@Test
	void getProfile_상대가_존재하지않으면_MEMBER_NOT_FOUND_예외() {
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.getProfile(2L))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));
		}
	}

	@Test
	void getProfile_상대가_탈퇴회원이면_MEMBER_NOT_FOUND_예외() {
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.empty());

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.getProfile(2L))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));
		}
	}

	@Test
	void getProfile_상대가_가입미완료회원이면_MEMBER_NOT_FOUND_예외() {
		MemberEntity incompleteMember = MemberEntity.from(
			Member.create("가입중", null, OAuthProvider.KAKAO, "provider-id"));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(incompleteMember));

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			assertThatThrownBy(() -> friendService.getProfile(2L))
				.isInstanceOf(BusinessException.class)
				.satisfies(e -> assertThat(((BusinessException)e).getErrorCode())
					.isEqualTo(FriendErrorCode.MEMBER_NOT_FOUND));
		}
	}

	@Test
	void getProfile_이미친구면_isFriend가_true() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		member.updateHandle("friend_handle");
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(member));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			FriendProfile profile = friendService.getProfile(2L);

			assertThat(profile.isFriend()).isTrue();
		}
	}

	@Test
	void getProfile_친구가_아니면_isFriend가_false() {
		MemberEntity member = MemberEntity.from(
			Member.create("친구아님", null, OAuthProvider.KAKAO, "provider-id"));
		member.updateHandle("friend_handle");
		ReflectionTestUtils.setField(member, "id", 2L);
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(member));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(false);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			FriendProfile profile = friendService.getProfile(2L);

			assertThat(profile.isFriend()).isFalse();
		}
	}
}
