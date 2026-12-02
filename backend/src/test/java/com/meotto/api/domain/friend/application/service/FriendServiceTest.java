package com.meotto.api.domain.friend.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

import com.meotto.api.domain.friend.domain.entity.FriendshipEntity;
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
	void addFriend_이미친구면_멱등하게_처리() {
		MemberEntity friendMember = MemberEntity.from(
			Member.create("친구", null, OAuthProvider.KAKAO, "provider-id"));
		when(memberRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(friendMember));
		when(friendshipRepository.existsByMemberIdAndFriendIdAndDeletedAtIsNull(1L, 2L)).thenReturn(true);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			friendService.addFriend(new AddFriendRequest(2L));

			verify(friendshipRepository, never()).save(any());
		}
	}
}
