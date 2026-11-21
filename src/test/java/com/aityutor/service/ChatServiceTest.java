package com.aityutor.service;
import com.aityutor.dto.ChatMessageRequest;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class ChatServiceTest {
 @Test void dtoRouteMapsMalformedModelResponse(){
  OllamaService ollama=mock(OllamaService.class);ChatMessageRequest request=new ChatMessageRequest("Hello",null);
  when(ollama.sendMessage(request)).thenThrow(new OllamaService.OllamaException("invalid JSON"));
  assertThrows(ChatService.MalformedModelResponseException.class,()->new ChatService(ollama).processMessage(request));
 }
 @Test void dtoRoutePreservesTimeout(){
  OllamaService ollama=mock(OllamaService.class);ChatMessageRequest request=new ChatMessageRequest("Hello",null);
  when(ollama.sendMessage(request)).thenThrow(new OllamaService.OllamaTimeoutException("timeout",null));
  assertThrows(OllamaService.OllamaTimeoutException.class,()->new ChatService(ollama).processMessage(request));
 }
}
