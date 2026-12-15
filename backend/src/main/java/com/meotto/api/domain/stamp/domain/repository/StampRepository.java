package com.meotto.api.domain.stamp.domain.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.meotto.api.domain.stamp.domain.entity.StampEntity;

public interface StampRepository extends JpaRepository<StampEntity, Long> {

	Optional<StampEntity> findByIdAndDeletedAtIsNull(Long id);

	List<StampEntity> findAllByReceiverIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long receiverId);
}
