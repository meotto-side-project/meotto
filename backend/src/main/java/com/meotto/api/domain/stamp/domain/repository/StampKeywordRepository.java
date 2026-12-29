package com.meotto.api.domain.stamp.domain.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;

public interface StampKeywordRepository extends JpaRepository<StampKeywordEntity, Long> {

	List<StampKeywordEntity> findAllByStampIdAndDeletedAtIsNull(Long stampId);

	List<StampKeywordEntity> findAllByStampIdInAndDeletedAtIsNull(Collection<Long> stampIds);

	@Query("SELECT sk.keyword AS keyword, COUNT(sk) AS count "
		+ "FROM StampKeywordEntity sk JOIN StampEntity s ON s.id = sk.stampId "
		+ "WHERE s.receiverId = :receiverId AND s.deletedAt IS NULL AND sk.deletedAt IS NULL "
		+ "GROUP BY sk.keyword")
	List<KeywordCountProjection> countByReceiverIdGroupByKeyword(
		@Param("receiverId")
		Long receiverId);
}
