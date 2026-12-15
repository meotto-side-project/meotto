package com.meotto.api.domain.stamp.domain.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.meotto.api.domain.stamp.domain.entity.StampKeywordEntity;

public interface StampKeywordRepository extends JpaRepository<StampKeywordEntity, Long> {

	List<StampKeywordEntity> findAllByStampIdAndDeletedAtIsNull(Long stampId);

	List<StampKeywordEntity> findAllByStampIdInAndDeletedAtIsNull(Collection<Long> stampIds);
}
