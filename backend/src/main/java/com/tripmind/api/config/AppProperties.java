package com.tripmind.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Gemini gemini
) {

    public record Jwt(String secret, long expirationMs) {
    }

    public record Gemini(String apiKey, String model, String baseUrl) {
    }
}
