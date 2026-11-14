package com.aityutor.controller;

import com.aityutor.dto.ChatMessageRequest;
import com.aityutor.dto.ChatMessageResponse;
import com.aityutor.service.ChatService;
import com.aityutor.service.OllamaService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ChatController.class)
class ChatControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ChatService chatService;

    @MockBean
    private OllamaService ollamaService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void shouldReturnCorrectResponseFormat() throws Exception {
        ChatMessageResponse mockResponse = new ChatMessageResponse();
        mockResponse.setCorrection("I went to the store yesterday");
        mockResponse.setFeedback("Good effort! Just a small grammar fix.");
        mockResponse.setFollowUpQuestion("What did you buy at the store?");

        when(chatService.processMessage(org.mockito.ArgumentMatchers.any(com.aityutor.dto.ChatMessageRequest.class))).thenReturn(mockResponse);

        ChatMessageRequest request = new ChatMessageRequest();
        request.setUserMessage("I goed to the store yesterday");

        mockMvc.perform(post("/api/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correction").value("I went to the store yesterday"))
                .andExpect(jsonPath("$.feedback").value("Good effort! Just a small grammar fix."))
                .andExpect(jsonPath("$.followUpQuestion").value("What did you buy at the store?"));
    }

    @Test
    void shouldReturn400ForBlankMessage() throws Exception {
        ChatMessageRequest request = new ChatMessageRequest();
        request.setUserMessage("");

        mockMvc.perform(post("/api/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturn400ForMissingMessage() throws Exception {
        ChatMessageRequest request = new ChatMessageRequest();

        mockMvc.perform(post("/api/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldAcceptOptionalConversationId() throws Exception {
        ChatMessageResponse mockResponse = new ChatMessageResponse();
        mockResponse.setCorrection(null);
        mockResponse.setFeedback("Perfect grammar!");
        mockResponse.setFollowUpQuestion("Tell me more about that.");

        when(chatService.processMessage(org.mockito.ArgumentMatchers.any(com.aityutor.dto.ChatMessageRequest.class))).thenReturn(mockResponse);

        ChatMessageRequest request = new ChatMessageRequest();
        request.setUserMessage("I love learning English");
        request.setConversationId("conv-123");

        mockMvc.perform(post("/api/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correction").isEmpty())
                .andExpect(jsonPath("$.feedback").value("Perfect grammar!"))
                .andExpect(jsonPath("$.followUpQuestion").value("Tell me more about that."));
    }
}
