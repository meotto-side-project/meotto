package com.meotto.api.domain.member.domain.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.meotto.api.domain.member.domain.entity.MemberEntity;
import com.meotto.api.domain.member.domain.model.enums.OAuthProvider;

public interface MemberRepository extends JpaRepository<MemberEntity, Long> {

	Optional<MemberEntity> findByIdAndDeletedAtIsNull(Long id);

	boolean existsByHandle(String handle);

	@Query("SELECT m FROM MemberEntity m WHERE m.provider = :provider "
		+ "AND m.providerId = :providerId AND m.deletedAt IS NULL")
	Optional<MemberEntity> findByProviderAndProviderId(
		@Param("provider")
		OAuthProvider provider,
		@Param("providerId")
		String providerId);

	Optional<MemberEntity> findByProviderAndProviderIdAndDeletedAtIsNotNull(
		OAuthProvider provider, String providerId);

	@Query("SELECT m FROM MemberEntity m WHERE m.deletedAt IS NULL AND m.handle IS NOT NULL "
		+ "AND m.id <> :excludeMemberId "
		+ "AND (LOWER(m.nickname) LIKE LOWER(CONCAT('%', :query, '%')) "
		+ "OR LOWER(m.handle) LIKE LOWER(CONCAT('%', :query, '%')))")
	List<MemberEntity> searchByNicknameOrHandle(
		@Param("query")
		String query,
		@Param("excludeMemberId")
		Long excludeMemberId);

	List<MemberEntity> findAllByIdInAndDeletedAtIsNull(Collection<Long> ids);

	Optional<MemberEntity> findByFcmTokenAndDeletedAtIsNull(String fcmToken);

	@Query("SELECT m FROM MemberEntity m WHERE m.deletedAt IS NULL AND m.lastActiveAt IS NOT NULL "
		+ "AND (m.notificationEnabled IS NULL OR m.notificationEnabled = true)")
	List<MemberEntity> findAllByLastActiveAtIsNotNullAndNotificationEnabledIsNotFalseAndDeletedAtIsNull();

	@Query("SELECT m FROM MemberEntity m WHERE m.deletedAt IS NULL "
		+ "AND (m.notificationEnabled IS NULL OR m.notificationEnabled = true)")
	List<MemberEntity> findAllByNotificationEnabledIsNotFalseAndDeletedAtIsNull();
}
