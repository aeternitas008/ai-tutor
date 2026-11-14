package com.aityutor.controller;

import com.aityutor.service.OllamaService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.anyString;
import java.util.List;

class LearningControllerTest {
    private final OllamaService ollama=mock(OllamaService.class);
    private final LearningController controller=new LearningController(ollama,new ObjectMapper());
    private final LearningController.AssessmentRequest request=new LearningController.AssessmentRequest(List.of("one","two","three","four","five"),"Travel");
    @Test void rejectsInvalidLevelAndIncompleteRoadmap() {
        when(ollama.generateJson(anyString(),anyString())).thenReturn("{\"level\":\"expert\",\"roadmap\":[]}");
        assertEquals(502,controller.assess(request).getStatusCode().value());
    }
    @Test void acceptsCompleteAssessment() {
        String step="{\"title\":\"Past tense\",\"objective\":\"Tell a story\",\"task\":\"Ask about yesterday\"}";
        when(ollama.generateJson(anyString(),anyString())).thenReturn("{\"level\":\"A2\",\"summary\":\"Develop past tenses\",\"strengths\":[\"Clear meaning\"],\"focusAreas\":[\"Verb forms\"],\"roadmap\":["+String.join(",",step,step,step,step)+"]}");
        assertEquals(200,controller.assess(request).getStatusCode().value());
    }
    @Test void preservesTimeoutStatus() {
        when(ollama.generateJson(anyString(),anyString())).thenThrow(new OllamaService.OllamaTimeoutException("timeout",null));
        assertEquals(504,controller.assess(request).getStatusCode().value());
    }
}
