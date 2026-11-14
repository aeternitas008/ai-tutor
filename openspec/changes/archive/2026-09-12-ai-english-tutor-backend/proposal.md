# AI English Tutor Backend — Proposal

## Why

Users need an accessible way to practice English conversation and receive immediate, intelligent feedback on their grammar and expression. An AI-powered coach running locally via Ollama provides private, low-latency feedback without requiring external API keys or paid services. This MVP establishes the core backend that powers the tutoring experience.

## What Changes

- **New REST API** with two endpoints:
  - `POST /api/chat/message` — accepts user text, sends it to Llama-2 via Ollama, returns structured feedback (correction, feedback, follow-up question)
  - `GET /api/chat/health` — health check confirming Ollama connectivity and model availability
- **Integration with Ollama** (local LLM server) using the `llama2` model via its REST API
- **Structured JSON responses** with correction, feedback, and follow-up question fields
- **Error handling** for model timeouts, connection failures, and malformed responses
- **Basic logging** for debugging and testing

## Capabilities

### New Capabilities

- `speaking-practice`: Core conversation flow — accept user messages, invoke Llama-2 via Ollama, return structured English coaching feedback

### Modified Capabilities

<!-- None — this is a greenfield project -->

## Impact

- **New code**: Spring Boot application with controller, service, DTO, and configuration classes
- **New dependencies**: Spring Web, optional Lombok for boilerplate reduction
- **External system**: Ollama running locally on `localhost:11434` (must be started separately)
- **No database**: In-memory only for MVP; persistence added later
- **No auth, no frontend**: Backend API only
