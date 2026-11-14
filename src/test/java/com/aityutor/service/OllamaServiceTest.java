package com.aityutor.service;

import com.aityutor.dto.ChatMessageResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.*;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OllamaServiceTest {

    @Mock
    private RestTemplate restTemplate;

    private OllamaService ollamaService;

    @BeforeEach
    void setUp() {
        ollamaService = new OllamaService("http://localhost:11434", "qwen2.5:14b", 30);
        // Use reflection to set the restTemplate mock
        try {
            var field = OllamaService.class.getDeclaredField("restTemplate");
            field.setAccessible(true);
            field.set(ollamaService, restTemplate);
        } catch (Exception e) {
            throw new RuntimeException("Failed to inject mock RestTemplate", e);
        }
    }

    @Test
    void shouldParseValidModelResponse() {
        String ollamaResponse = """
                {"model":"qwen2.5:14b","created_at":"2024-01-01T00:00:00Z","response":"{\\"correction\\":\\"I went to the store\\",\\"feedback\\":\\"Good job!\\",\\"followUpQuestion\\":\\"What did you buy?\\"}","done":true}\
                """;

        when(restTemplate.exchange(
                eq("http://localhost:11434/api/generate"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(String.class)))
                .thenReturn(new ResponseEntity<>(ollamaResponse, HttpStatus.OK));

        ChatMessageResponse response = ollamaService.sendMessage("I goed to the store");

        org.mockito.Mockito.verify(restTemplate).exchange(
                eq("http://localhost:11434/api/generate"), eq(HttpMethod.POST),
                org.mockito.ArgumentMatchers.argThat((HttpEntity<?> entity) -> {
                    var body = (java.util.Map<?, ?>) entity.getBody();
                    return "2m".equals(body.get("keep_alive"))
                            && Integer.valueOf(16384).equals(((java.util.Map<?, ?>) body.get("options")).get("num_ctx"));
                }), eq(String.class));
        assertNotNull(response);
        assertEquals("I went to the store", response.getCorrection());
        assertEquals("Good job!", response.getFeedback());
        assertEquals("What did you buy?", response.getFollowUpQuestion());
    }

    @Test
    void shouldThrowExceptionOnTimeout() {
        when(restTemplate.exchange(
                eq("http://localhost:11434/api/generate"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(String.class)))
                .thenThrow(new ResourceAccessException("Connection timed out"));

        assertThrows(OllamaService.OllamaTimeoutException.class, () -> {
            ollamaService.sendMessage("test message");
        });
    }

    @Test
    void shouldReturnHealthyWhenOllamaResponds() {
        when(restTemplate.getForEntity("http://localhost:11434/api/tags", String.class))
                .thenReturn(new ResponseEntity<>("{\"models\":[{\"name\":\"qwen2.5:14b\"}]}", HttpStatus.OK));

        assertTrue(ollamaService.isHealthy());
    }

    @Test
    void shouldReturnUnhealthyWhenOllamaFails() {
        when(restTemplate.getForEntity("http://localhost:11434/api/tags", String.class))
                .thenThrow(new ResourceAccessException("Connection refused"));

        assertFalse(ollamaService.isHealthy());
    }
}
