# AI English Tutor — Design Document

## Context

The project is a greenfield Spring Boot application. There is no existing codebase, database, or external service integration. Ollama with the `llama2` model will run locally on `localhost:11434` and must be started separately. The MVP focuses on a single conversation flow with no persistence, authentication, or frontend.

## Goals / Non-Goals

**Goals:**
- Minimal, clean Spring Boot application with two REST endpoints
- Integration with Ollama's REST API for Llama-2 model calls
- Structured JSON request/response handling with proper error responses
- Configurable Ollama connection settings via `application.yml`
- Basic logging for debugging and testing

**Non-Goals:**
- Database integration or data persistence
- User authentication or session management
- Conversation history or state management
- Speech-to-text or text-to-speech
- Frontend application
- Containerization or deployment configuration
- Load testing or performance optimization

## Decisions

### Decision 1: Use RestTemplate instead of WebClient

**Choice:** Use Spring's `RestTemplate` for HTTP calls to Ollama.

**Rationale:**
- `RestTemplate` is simpler for a single synchronous endpoint with no streaming requirements
- The Llama-2 model call is a straightforward request/response pattern
- `WebClient` (reactive) adds complexity that is unnecessary for this MVP
- `RestTemplate` is included in Spring Boot's auto-configuration, requiring minimal setup

**Alternatives considered:**
- `WebClient` — reactive, more flexible, but overkill for synchronous single-call MVP
- `HttpClient` (Java 11+) — no Spring integration, more boilerplate

### Decision 2: Synchronous model call with timeout

**Choice:** Use `RestTemplate` with a configurable timeout (default 30 seconds).

**Rationale:**
- The MVP does not require async processing or webhooks
- A 30-second timeout balances user patience with Llama-2's generation time
- Timeout is configurable via `application.yml` for different environments

**Alternatives considered:**
- Async with `CompletableFuture` — adds complexity for no MVP benefit
- No timeout — would block threads indefinitely if Ollama hangs

### Decision 3: In-memory DTO with Jackson for JSON parsing

**Choice:** Use plain DTO classes with Jackson annotations for request/response mapping.

**Rationale:**
- Jackson is auto-configured by Spring Boot — no additional dependencies
- DTOs provide type safety and IDE support over raw `Map<String, Object>`
- Simple enough that validation annotations (e.g., `@NotBlank`) add clarity without boilerplate

**Alternatives considered:**
- `Map<String, Object>` — less type-safe, no compile-time checks
- Record classes — cleaner syntax but less flexible for future extension (e.g., adding getters with custom logic)

### Decision 4: Service layer separation

**Choice:** Separate `ChatController` (HTTP handling) from `ChatService` (business logic and Ollama integration).

**Rationale:**
- Keeps HTTP concerns (request parsing, response formatting) separate from LLM integration logic
- Makes the service layer testable with mocks (e.g., mock Ollama responses)
- Follows standard Spring Boot layered architecture

**Alternatives considered:**
- Single controller — acceptable for MVP but harder to test Ollama integration in isolation

### Decision 5: System prompt as a constant

**Choice:** Define the system prompt as a `private static final` constant in the service class.

**Rationale:**
- The prompt is fixed for the MVP and does not need external configuration
- Keeping it in code avoids file I/O and simplifies deployment
- Can be moved to `application.yml` or a database later if needed

**Alternatives considered:**
- External prompt file — unnecessary complexity for a fixed prompt
- Configurable prompt — useful later but not needed for MVP

## Risks / Trade-offs

| Risk | Impact | Mitigation |
|------|--------|------------|
| Ollama not running or slow | Users cannot get feedback | Health check endpoint, clear error messages, configurable timeout |
| Llama-2 returns malformed JSON | Response parsing fails | Try-catch around JSON parsing, return 502 with descriptive error |
| Long generation times | User waits too long | Default 30s timeout, configurable via `application.yml` |
| No conversation state | Each message is independent | Accepted for MVP; conversation history added in future version |
| No rate limiting | Local Ollama may be overwhelmed | Not critical for single-user MVP; add later if needed |

## Migration Plan

This is a greenfield project — no migration from existing code is needed.

**Deployment steps:**
1. Install and start Ollama: `ollama pull llama2 && ollama serve`
2. Build the Spring Boot application: `./mvnw clean package`
3. Run the application: `java -jar target/ai-tutor-0.0.1-SNAPSHOT.jar`
4. Verify with `GET /api/chat/health`

**Rollback:** Not applicable — no existing system to roll back from. Delete the project directory to remove.

## Open Questions

None at this time. All technical decisions have been resolved based on the MVP scope.
