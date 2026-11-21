package com.aityutor.dto;

public class ChatMessageResponse {

    private String correction;
    private String feedback;
    private String coaching;
    private String followUpQuestion;

    public ChatMessageResponse() {
    }

    public ChatMessageResponse(String correction, String feedback, String followUpQuestion) {
        this.correction = correction;
        this.feedback = feedback;
        this.followUpQuestion = followUpQuestion;
    }

    public String getCorrection() {
        return correction;
    }

    public void setCorrection(String correction) {
        this.correction = correction;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public String getCoaching() {
        return coaching;
    }

    public void setCoaching(String coaching) {
        this.coaching = coaching;
    }

    public String getFollowUpQuestion() {
        return followUpQuestion;
    }

    public void setFollowUpQuestion(String followUpQuestion) {
        this.followUpQuestion = followUpQuestion;
    }
}
