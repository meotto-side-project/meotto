package com.meotto.api.domain.auth.infrastructure.oauth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

@ExtendWith(MockitoExtension.class)
class OAuthStateStoreTest {

	@Mock
	private RedisTemplate<String, String> redisTemplate;

	@Mock
	private ValueOperations<String, String> valueOperations;

	private OAuthStateStore oAuthStateStore;

	@BeforeEach
	void setUp() {
		oAuthStateStore = new OAuthStateStore(redisTemplate);
	}

	@Test
	void issue_provider를_TTL과_함께_저장하고_state를_발급한다() {
		when(redisTemplate.opsForValue()).thenReturn(valueOperations);

		String state = oAuthStateStore.issue("kakao");

		assertThat(state).isNotBlank();
		verify(valueOperations).set(eq("oauth:state:" + state), eq("kakao"), anyLong(), eq(TimeUnit.SECONDS));
	}

	@Test
	void validate_저장된_provider와_일치하면_성공하고_1회성으로_소비된다() {
		when(redisTemplate.opsForValue()).thenReturn(valueOperations);
		when(valueOperations.getAndDelete("oauth:state:state-123")).thenReturn("kakao");

		boolean result = oAuthStateStore.validate("kakao", "state-123");

		assertThat(result).isTrue();
		verify(valueOperations).getAndDelete("oauth:state:state-123");
	}

	@Test
	void validate_provider가_다르면_실패한다() {
		when(redisTemplate.opsForValue()).thenReturn(valueOperations);
		when(valueOperations.getAndDelete("oauth:state:state-123")).thenReturn("naver");

		boolean result = oAuthStateStore.validate("kakao", "state-123");

		assertThat(result).isFalse();
	}

	@Test
	void validate_만료되었거나_없는_state면_실패한다() {
		when(redisTemplate.opsForValue()).thenReturn(valueOperations);
		when(valueOperations.getAndDelete("oauth:state:state-123")).thenReturn(null);

		boolean result = oAuthStateStore.validate("kakao", "state-123");

		assertThat(result).isFalse();
	}

	@Test
	void validate_state가_null이면_Redis를_조회하지_않고_실패한다() {
		boolean result = oAuthStateStore.validate("kakao", null);

		assertThat(result).isFalse();
	}
}
