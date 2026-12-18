package com.meotto.api.domain.auth.infrastructure.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class NaverClientConfig {

	@Bean
	public WebClient naverApiWebClient() {
		return WebClient.builder()
			.baseUrl("https://openapi.naver.com")
			.build();
	}

	@Bean
	public WebClient naverAuthWebClient() {
		return WebClient.builder()
			.baseUrl("https://nid.naver.com")
			.build();
	}
}
