package com.aityutor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

public class ChatMessageRequest {

    @NotBlank(message = "userMessage must not be blank")
    @Size(max = 4000)
    private String userMessage;

    @Size(max = 20)
    private List<Map<String, String>> history = List.of();
    private String level = "B1";
    private String topic = "Everyday life";
    public List<Map<String, String>> getHistory() { return history; }
    public void setHistory(List<Map<String, String>> history) { this.history = history; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }

    @Size(max=200) private String learningGoal;
    @Size(max=1500) private String learningFocus;
    public String getLearningGoal(){return learningGoal;}
    public void setLearningGoal(String value){learningGoal=value;}
    public String getLearningFocus(){return learningFocus;}
    public void setLearningFocus(String value){learningFocus=value;}
    private String conversationId;

    public ChatMessageRequest() {
    }

    public ChatMessageRequest(String userMessage, String conversationId) {
        this.userMessage = userMessage;
        this.conversationId = conversationId;
    }

    public String getUserMessage() {
        return userMessage;
    }

    public void setUserMessage(String userMessage) {
        this.userMessage = userMessage;
    }

    public String getConversationId() {
        return conversationId;
    }

    public void setConversationId(String conversationId) {
        this.conversationId = conversationId;
    }
}
