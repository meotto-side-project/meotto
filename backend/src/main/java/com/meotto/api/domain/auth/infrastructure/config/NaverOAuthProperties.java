package com.meotto.api.domain.auth.infrastructure.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "naver")
public class NaverOAuthProperties {

	private String clientId;
	private String clientSecret;
}
