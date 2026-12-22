package com.meotto.api.domain.auth.infrastructure.oauth;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OAuthStateStore {

	public static final long TTL_SECONDS = 300;

	private static final String PREFIX = "oauth:state:";

	private final RedisTemplate<String, String> redisTemplate;

	public String issue(String provider) {
		String state = UUID.randomUUID().toString();
		redisTemplate.opsForValue().set(PREFIX + state, provider, TTL_SECONDS, TimeUnit.SECONDS);
		return state;
	}

	public boolean validate(String provider, String state) {
		if (state == null || state.isBlank()) {
			return false;
		}

		String storedProvider = redisTemplate.opsForValue().getAndDelete(PREFIX + state);
		return storedProvider != null && storedProvider.equals(provider);
	}
}
