package com.aityutor.dto;

public class HealthResponse {

    private String status;
    private String model;

    public HealthResponse() {
    }

    public HealthResponse(String status, String model) {
        this.status = status;
        this.model = model;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }
}
