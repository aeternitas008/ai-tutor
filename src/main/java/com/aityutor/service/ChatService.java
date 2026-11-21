package com.aityutor.service;

import com.aityutor.dto.ChatMessageResponse;
import com.aityutor.service.OllamaService.OllamaException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private final OllamaService ollamaService;

    public ChatService(OllamaService ollamaService) {
        this.ollamaService = ollamaService;
    }

    public ChatMessageResponse processMessage(com.aityutor.dto.ChatMessageRequest request) {
        try {
            return ollamaService.sendMessage(request);
        } catch (OllamaService.OllamaTimeoutException e) {
            throw e;
        } catch (OllamaException e) {
            throw new MalformedModelResponseException("Failed to get a valid coaching response", e);
        }
    }

    /**
     * Processes a user message and returns coaching feedback from the LLM.
     */
    public ChatMessageResponse processMessage(String userMessage) {
        if (userMessage == null || userMessage.isBlank()) {
            throw new IllegalArgumentException("userMessage must not be blank");
        }

        log.info("Processing user message (length={}): {}", userMessage.length(), userMessage);

        try {
            ChatMessageResponse response = ollamaService.sendMessage(userMessage);
            log.info("Received response from Ollama — correction={}, feedback length={}",
                    response.getCorrection(),
                    response.getFeedback() != null ? response.getFeedback().length() : 0);
            return response;
        } catch (OllamaService.OllamaTimeoutException e) {
            log.error("Ollama timeout for message: {}", userMessage, e);
            throw e;
        } catch (OllamaException e) {
            log.error("Ollama error for message: {}", userMessage, e);
            throw new MalformedModelResponseException("Failed to get valid response from the model: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("Unexpected error processing message: {}", userMessage, e);
            throw new RuntimeException("An unexpected error occurred while processing your message", e);
        }
    }

    /**
     * Custom exception for malformed model responses.
     */
    public static class MalformedModelResponseException extends RuntimeException {
        public MalformedModelResponseException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
