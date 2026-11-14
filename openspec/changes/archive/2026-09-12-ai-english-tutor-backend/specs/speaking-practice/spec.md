## Purpose

Enables users to practice English conversation and receive AI-powered feedback on grammar, expression, and fluency through a structured REST API backed by a local LLM.

## ADDED Requirements

### Requirement: Send message and receive coaching feedback

The system SHALL accept a user's English message via a REST endpoint, invoke the Llama-2 model through Ollama, and return structured coaching feedback including a correction (if needed), encouraging feedback, and a follow-up question.

#### Scenario: Successful message processing

- **WHEN** client sends `POST /api/chat/message` with JSON body `{"userMessage": "I goed to the store yesterday"}`
- **THEN** the system returns HTTP 200 with a JSON body containing `correction`, `feedback`, and `followUpQuestion` fields
- **AND** the `correction` field contains a grammatically correct version of the user's message
- **AND** the `feedback` field contains an encouraging comment
- **AND** the `followUpQuestion` field contains a natural follow-up question to continue the conversation

#### Scenario: Message without grammar errors

- **WHEN** client sends `POST /api/chat/message` with a grammatically correct message
- **THEN** the system returns HTTP 200 with `correction` set to `null`
- **AND** the `feedback` field contains positive reinforcement
- **AND** the `followUpQuestion` field contains a relevant follow-up question

#### Scenario: Optional conversation ID included

- **WHEN** client sends `POST /api/chat/message` with `conversationId` field in the request body
- **THEN** the system accepts the field without error
- **AND** the system processes the message normally (the conversationId is accepted for future use but not enforced in MVP)

#### Scenario: Missing userMessage field

- **WHEN** client sends `POST /api/chat/message` without the `userMessage` field or with an empty string
- **THEN** the system returns HTTP 400 Bad Request with an error message

### Requirement: Health check endpoint

The system SHALL provide a health check endpoint that verifies the Ollama connection and confirms the Llama-2 model is available.

#### Scenario: Health check with Ollama available

- **WHEN** client sends `GET /api/chat/health`
- **THEN** the system returns HTTP 200 OK with a JSON body indicating the Ollama connection is healthy
- **AND** the response includes the model name and status

#### Scenario: Health check with Ollama unavailable

- **WHEN** client sends `GET /api/chat/health` and Ollama is not running or unreachable
- **THEN** the system returns HTTP 503 Service Unavailable with an error message describing the connection failure

### Requirement: Ollama integration with system prompt

The system SHALL send user messages to Ollama's REST API with a predefined system prompt that configures the Llama-2 model to act as an English speaking coach.

#### Scenario: System prompt sent with user message

- **WHEN** the system processes a user message
- **THEN** it constructs a request to `http://localhost:11434/api/generate` with the system prompt and user message
- **AND** the system prompt configures the model to return JSON with `correction`, `feedback`, and `followUpQuestion` fields

#### Scenario: Model timeout handling

- **WHEN** the Llama-2 model does not respond within the configured timeout period
- **THEN** the system returns HTTP 504 Gateway Timeout with an appropriate error message

#### Scenario: Malformed model response

- **WHEN** the Llama-2 model returns a response that cannot be parsed as valid JSON
- **THEN** the system returns HTTP 502 Bad Gateway with an error message indicating the model response was invalid

### Requirement: Structured JSON response format

The system SHALL return all responses in a consistent JSON format with clearly defined fields.

#### Scenario: Response contains required fields

- **WHEN** a successful response is returned from `POST /api/chat/message`
- **THEN** the JSON body contains exactly these fields: `correction` (string or null), `feedback` (string), `followUpQuestion` (string)
- **AND** all string fields are non-empty except `correction` which may be null

#### Scenario: Error response format

- **WHEN** an error occurs during message processing
- **THEN** the JSON body contains an `error` field with a human-readable description
- **AND** the HTTP status code reflects the error type (400, 502, 503, or 504)
