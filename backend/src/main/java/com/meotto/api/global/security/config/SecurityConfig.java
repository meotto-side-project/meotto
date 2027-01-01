package com.meotto.api.global.security.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.meotto.api.global.security.handler.CustomAccessDeniedHandler;
import com.meotto.api.global.security.handler.CustomAuthenticationEntryPoint;
import com.meotto.api.global.security.jwt.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

	private final JwtAuthenticationFilter jwtAuthenticationFilter;
	private final CustomAuthenticationEntryPoint authenticationEntryPoint;
	private final CustomAccessDeniedHandler accessDeniedHandler;

	@Value("${cors.allowed-origins}")
	private List<String> allowedOrigins;

	@Bean
	public WebSecurityCustomizer webSecurityCustomizer() {
		return web -> web.ignoring()
			.requestMatchers("/error", "/favicon.ico")
			.requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**");
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		return http
			.csrf(AbstractHttpConfigurer::disable)
			.cors(cors -> cors.configurationSource(corsConfigurationSource()))
			.httpBasic(AbstractHttpConfigurer::disable)
			.formLogin(AbstractHttpConfigurer::disable)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.exceptionHandling(exception -> exception
				.authenticationEntryPoint(authenticationEntryPoint)
				.accessDeniedHandler(accessDeniedHandler))
			.authorizeHttpRequests(auth -> auth
				.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

				.requestMatchers("/api/auth/logout").authenticated()
				.requestMatchers("/api/auth/**").permitAll()
				.requestMatchers("/api/members/handle-suggestion").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/members/me").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/members/me/signup-profile").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/members/me/profile-image").authenticated()
				.requestMatchers(HttpMethod.PATCH, "/api/members/me/profile").authenticated()
				.requestMatchers(HttpMethod.PATCH, "/api/members/me/settings").authenticated()
				.requestMatchers(HttpMethod.PATCH, "/api/members/me/settings/sent-praise-visibility").authenticated()
				.requestMatchers(HttpMethod.DELETE, "/api/members/me").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/members/me/share-link").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/share-links/*").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/stamps").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/stamps/*").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/home/guest").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/home").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/home/new-letters").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/home/new-letters/read").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/boards/me/stamps").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/boards/me/friends").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/badges/me").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/attendance/check-in").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/friends/search").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/friends/*").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/friends").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/friends").authenticated()
				.requestMatchers(HttpMethod.POST, "/api/notifications/fcm-token").authenticated()
				.requestMatchers(HttpMethod.DELETE, "/api/notifications/fcm-token").authenticated()

				.requestMatchers("/admin/**").hasRole("ADMIN")

				.anyRequest().permitAll())
			.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
			.build();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(allowedOrigins);
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(List.of("*"));
		configuration.setAllowCredentials(true);
		configuration.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}
}
