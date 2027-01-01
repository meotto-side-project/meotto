package com.meotto.api.domain.stamp.domain.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.meotto.api.domain.stamp.domain.entity.StampEntity;

public interface StampRepository extends JpaRepository<StampEntity, Long> {

	Optional<StampEntity> findByIdAndDeletedAtIsNull(Long id);

	Optional<StampEntity> findByIdAndReceiverIdAndDeletedAtIsNull(Long id, Long receiverId);

	List<StampEntity> findAllByReceiverIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long receiverId);

	Page<StampEntity> findAllByReceiverIdAndDeletedAtIsNull(Long receiverId, Pageable pageable);

	long countByReceiverIdAndReadAtIsNullAndDeletedAtIsNull(Long receiverId);

	long countBySenderIdAndDeletedAtIsNull(Long senderId);

	long countByReceiverIdAndDeletedAtIsNull(Long receiverId);

	List<StampEntity> findAllByReceiverIdAndReadAtIsNullAndDeletedAtIsNullOrderByCreatedAtAsc(Long receiverId);

	List<StampEntity> findAllByIdInAndDeletedAtIsNull(Collection<Long> ids);

	@Query("SELECT s FROM StampEntity s WHERE s.receiverId = :receiverId "
		+ "AND s.createdAt >= :start AND s.createdAt < :end AND s.deletedAt IS NULL "
		+ "ORDER BY s.createdAt ASC")
	List<StampEntity> findAllByReceiverIdAndCreatedAtInRange(
		@Param("receiverId")
		Long receiverId,
		@Param("start")
		LocalDateTime start,
		@Param("end")
		LocalDateTime end);

	@Query("SELECT s FROM StampEntity s WHERE s.deletedAt IS NULL "
		+ "AND ((s.senderId = :memberId AND s.receiverId IN :friendIds) "
		+ "OR (s.receiverId = :memberId AND s.senderId IN :friendIds))")
	List<StampEntity> findAllExchangedWithFriends(
		@Param("memberId")
		Long memberId,
		@Param("friendIds")
		Collection<Long> friendIds);

	@Query("SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END FROM StampEntity s "
		+ "WHERE s.senderId = :senderId AND s.createdAt >= :start AND s.createdAt < :end AND s.deletedAt IS NULL")
	boolean existsBySenderIdAndCreatedAtInRange(
		@Param("senderId")
		Long senderId,
		@Param("start")
		LocalDateTime start,
		@Param("end")
		LocalDateTime end);
}
