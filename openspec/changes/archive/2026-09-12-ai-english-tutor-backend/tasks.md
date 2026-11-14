# AI English Tutor — Implementation Tasks

## 1. Project Setup

- [x] 1.1 Initialize Spring Boot project with Maven, Java 17, and Spring Web dependency; verify `./mvnw clean compile` succeeds
- [x] 1.2 Create `application.yml` with Ollama configuration (base URL, timeout, model name) under `src/main/resources/`
- [x] 1.3 Create the main Spring Boot application class `AiTutorApplication.java` with `@SpringBootApplication` annotation
- [x] 1.4 Add a `.gitignore` entry for `target/`, `*.jar`, and IDE files; verify project structure is clean

## 2. DTO Classes

- [x] 2.1 Create `ChatMessageRequest.java` with `userMessage` (String, required) and `conversationId` (String, optional) fields; verify field validation works with a unit test
- [x] 2.2 Create `ChatMessageResponse.java` with `correction` (String or null), `feedback` (String), and `followUpQuestion` (String) fields; verify JSON serialization produces correct output
- [x] 2.3 Create `HealthResponse.java` with `status` (String) and `model` (String) fields; verify JSON serialization

## 3. Ollama Integration Service

- [x] 3.1 Create `OllamaService.java` with a method `sendToModel(String userMessage)` that builds and executes an HTTP POST to `http://localhost:11434/api/generate` using `RestTemplate`; verify with a mock HTTP server that the request format is correct
- [x] 3.2 Implement the system prompt construction in `OllamaService` that configures Llama-2 as an English coach and requests JSON output
- [x] 3.3 Parse Ollama's response and extract the generated text; verify parsing works with a sample Llama-2 JSON response
- [x] 3.4 Add error handling for connection failures, timeouts, and malformed JSON responses; verify each error case returns the correct exception type

## 4. Chat Service (Business Logic)

- [x] 4.1 Create `ChatService.java` that uses `OllamaService` to send user messages and parse the response into `ChatMessageResponse`
- [x] 4.2 Implement validation in `ChatService` that rejects empty or null `userMessage` inputs
- [x] 4.3 Add logging in `ChatService` for incoming requests, Ollama calls, and responses; verify logs appear in console during testing
- [x] 4.4 Handle the case where Ollama returns non-JSON by catching parsing errors and returning a descriptive error message

## 5. REST Controller

- [x] 5.1 Create `ChatController.java` with `@RestController` and `@RequestMapping("/api/chat")`
- [x] 5.2 Implement `POST /api/chat/message` endpoint that accepts `ChatMessageRequest`, calls `ChatService`, and returns `ChatMessageResponse`; verify with curl that the endpoint accepts valid input and returns correct JSON
- [x] 5.3 Implement `GET /api/chat/health` endpoint that calls `OllamaService` to check Ollama connectivity and returns `HealthResponse`; verify with curl that it returns 200 when Ollama is running and 503 when it is not
- [x] 5.4 Add `@ExceptionHandler` methods in `ChatController` to handle validation errors (400), Ollama errors (502/504), and general errors (500); verify each error type returns the correct HTTP status and error message

## 6. Testing and Verification

- [x] 6.1 Write an integration test for `ChatController` using `@WebMvcTest` that mocks `ChatService` and verifies the response format for a valid message
- [x] 6.2 Write a unit test for `OllamaService` using a mock `RestTemplate` that verifies the correct HTTP request is sent to Ollama
- [ ] 6.3 End-to-end verification: start Ollama with `llama2`, start the Spring Boot app, and send a curl request to `POST /api/chat/message` confirming the response contains all three fields
- [ ] 6.4 End-to-end verification: send a curl request to `GET /api/chat/health` confirming the health check works

## 7. Documentation

- [x] 7.1 Update `README.md` with setup instructions: how to install Ollama, pull `llama2`, start Ollama, build and run the Spring Boot app
- [x] 7.2 Add curl or Postman examples to `README.md` showing how to test both endpoints
- [x] 7.3 Document the expected JSON request/response formats in `README.md`
