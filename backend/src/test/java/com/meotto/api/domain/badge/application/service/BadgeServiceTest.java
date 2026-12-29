package com.meotto.api.domain.badge.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

import com.meotto.api.domain.attendance.domain.repository.AttendanceRepository;
import com.meotto.api.domain.badge.domain.model.BadgeItem;
import com.meotto.api.domain.badge.domain.model.enums.BadgeType;
import com.meotto.api.domain.friend.domain.repository.FriendshipRepository;
import com.meotto.api.domain.stamp.domain.repository.StampRepository;
import com.meotto.api.global.security.context.SecurityUtil;

@ExtendWith(MockitoExtension.class)
class BadgeServiceTest {

	@InjectMocks
	private BadgeService badgeService;

	@Mock
	private FriendshipRepository friendshipRepository;

	@Mock
	private StampRepository stampRepository;

	@Mock
	private AttendanceRepository attendanceRepository;

	private Map<BadgeType, Boolean> toAcquiredMap(List<BadgeItem> items) {
		return items.stream().collect(
			java.util.stream.Collectors.toMap(BadgeItem::badgeType, BadgeItem::acquired));
	}

	@Test
	void getMyBadges_모든_지표가_0이면_모든_배지가_미획득이다() {
		when(friendshipRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countBySenderIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countByReceiverIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(attendanceRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			List<BadgeItem> badges = badgeService.getMyBadges();

			assertThat(badges).hasSize(BadgeType.values().length);
			assertThat(badges).allSatisfy(item -> assertThat(item.acquired()).isFalse());
		}
	}

	@Test
	void getMyBadges_친구_수가_임계값_이상이면_해당_배지가_획득된다() {
		when(friendshipRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(5L);
		when(stampRepository.countBySenderIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countByReceiverIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(attendanceRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Map<BadgeType, Boolean> acquiredMap = toAcquiredMap(badgeService.getMyBadges());

			assertThat(acquiredMap.get(BadgeType.KETCHUP)).isTrue();
			assertThat(acquiredMap.get(BadgeType.JUICE)).isTrue();
		}
	}

	@Test
	void getMyBadges_보낸_도장_수가_임계값_미만이면_미획득이다() {
		when(friendshipRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countBySenderIdAndDeletedAtIsNull(1L)).thenReturn(9L);
		when(stampRepository.countByReceiverIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(attendanceRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Map<BadgeType, Boolean> acquiredMap = toAcquiredMap(badgeService.getMyBadges());

			assertThat(acquiredMap.get(BadgeType.PASTA)).isFalse();
		}
	}

	@Test
	void getMyBadges_토마토_주고받기_합산이_임계값_이상이면_획득된다() {
		when(friendshipRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countBySenderIdAndDeletedAtIsNull(1L)).thenReturn(10L);
		when(stampRepository.countByReceiverIdAndDeletedAtIsNull(1L)).thenReturn(10L);
		when(attendanceRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Map<BadgeType, Boolean> acquiredMap = toAcquiredMap(badgeService.getMyBadges());

			assertThat(acquiredMap.get(BadgeType.PIZZA)).isTrue();
		}
	}

	@Test
	void getMyBadges_출석_횟수가_임계값_이상이면_획득된다() {
		when(friendshipRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countBySenderIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(stampRepository.countByReceiverIdAndDeletedAtIsNull(1L)).thenReturn(0L);
		when(attendanceRepository.countByMemberIdAndDeletedAtIsNull(1L)).thenReturn(7L);

		try (MockedStatic<SecurityUtil> mocked = mockStatic(SecurityUtil.class)) {
			mocked.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

			Map<BadgeType, Boolean> acquiredMap = toAcquiredMap(badgeService.getMyBadges());

			assertThat(acquiredMap.get(BadgeType.HAMBURGER)).isTrue();
		}
	}
}
