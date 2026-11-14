package com.aityutor.controller;

import com.aityutor.dto.ChatMessageRequest;
import com.aityutor.dto.ChatMessageResponse;
import com.aityutor.dto.HealthResponse;
import com.aityutor.service.ChatService;
import com.aityutor.service.OllamaService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ChatService chatService;
    private final OllamaService ollamaService;

    public ChatController(ChatService chatService, OllamaService ollamaService) {
        this.chatService = chatService;
        this.ollamaService = ollamaService;
    }

    /**
     * POST /api/chat/message — Accepts a user message and returns AI coaching feedback.
     */
    @PostMapping("/message")
    public ResponseEntity<ChatMessageResponse> sendMessage(@Valid @RequestBody ChatMessageRequest request) {
        log.info("Received chat message request");
        try {
            ChatMessageResponse response = chatService.processMessage(request);
            return ResponseEntity.ok(response);
        } catch (ChatService.MalformedModelResponseException e) {
            log.error("Malformed model response: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(createErrorResponse("The model returned an invalid response. Please try again."));
        } catch (OllamaService.OllamaTimeoutException e) {
            log.error("Ollama timeout: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.GATEWAY_TIMEOUT)
                    .body(createErrorResponse("The model took too long to respond. Please try again."));
        } catch (Exception e) {
            log.error("Unexpected error: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("An unexpected error occurred. Please try again later."));
        }
    }

    /**
     * GET /api/chat/health — Health check endpoint.
     */
    @GetMapping("/health")
    public ResponseEntity<HealthResponse> health() {
        log.debug("Health check requested");
        String modelName = ollamaService.getModelName();
        boolean healthy = ollamaService.isHealthy();

        if (healthy) {
            log.info("Ollama health check passed — model: {}", modelName);
            return ResponseEntity.ok(new HealthResponse("healthy", modelName));
        } else {
            log.warn("Ollama health check failed");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new HealthResponse("unhealthy", modelName));
        }
    }

    private ChatMessageResponse createErrorResponse(String errorMessage) {
        ChatMessageResponse response = new ChatMessageResponse();
        response.setFeedback(errorMessage);
        response.setCorrection(null);
        response.setFollowUpQuestion(null);
        return response;
    }
}
