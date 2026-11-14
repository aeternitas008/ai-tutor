# ai-tutor

AI-powered English speaking tutor backend. This Spring Boot application helps users practice English by providing intelligent feedback on their messages through a local LLM (Qwen 2.5 14B via Ollama).

## Prerequisites

- **Java 17+** (JDK installed)
- **Maven 3.8+** (for building the project)
- **Ollama** (running locally with the `qwen2.5:14b` model)

## Setup Ollama

1. **Install Ollama**: Follow instructions at https://ollama.ai

2. **Pull the qwen2.5:14b model**:
   ```bash
   ollama pull qwen2.5:14b
   ```

3. **Start Ollama** (keep it running in the background):
   ```bash
   ollama serve
   ```

   By default, Ollama runs on `http://localhost:11434`. If you need a different port, update `ollama.base-url` in `src/main/resources/application.yml`.

## Build and Run

1. **Build the project**:
   ```bash
   mvn clean package
   ```

2. **Run the application**:
   ```bash
   java -jar target/ai-tutor-0.0.1-SNAPSHOT.jar
   ```

   The application starts on `http://localhost:8080`.

   Alternatively, run directly with Maven:
   ```bash
   mvn spring-boot:run
   ```

## API Endpoints

### Health Check

Verify that Ollama is connected and the model is available:

```bash
curl http://localhost:8080/api/chat/health
```

**Response (healthy):**
```json
{
  "status": "healthy",
  "model": "qwen2.5:14b"
}
```

**Response (unhealthy — Ollama not running):**
```json
{
  "status": "unhealthy",
  "model": "qwen2.5:14b"
}
```
HTTP Status: `503 Service Unavailable`

### Send Message

Send a message and receive AI-powered English coaching feedback:

```bash
curl -X POST http://localhost:8080/api/chat/message \
  -H "Content-Type: application/json" \
  -d '{
    "userMessage": "I goed to the store yesterday"
  }'
```

**Response:**
```json
{
  "correction": "I went to the store yesterday",
  "feedback": "Great effort! Your sentence structure was good. Just remember that 'go' is an irregular verb — the past tense is 'went', not 'goed'.",
  "followUpQuestion": "What did you buy at the store?"
}
```

**With optional conversation ID:**
```bash
curl -X POST http://localhost:8080/api/chat/message \
  -H "Content-Type: application/json" \
  -d '{
    "userMessage": "I goed to the store yesterday",
    "conversationId": "conv-123"
  }'
```

### Error Responses

**Missing or blank message (400 Bad Request):**
```json
{
  "error": "userMessage must not be blank"
}
```

**Model timeout (504 Gateway Timeout):**
```json
{
  "error": "The model took too long to respond. Please try again."
}
```

**Invalid model response (502 Bad Gateway):**
```json
{
  "error": "The model returned an invalid response. Please try again."
}
```

## JSON Request/Response Format

### Request (`POST /api/chat/message`)

```json
{
  "userMessage": "string (required, non-empty)",
  "conversationId": "string (optional)"
}
```

### Response (`POST /api/chat/message`)

```json
{
  "correction": "string or null — corrected version of the user's message, or null if no correction needed",
  "feedback": "string — encouraging feedback and explanation",
  "followUpQuestion": "string — a natural follow-up question to continue the conversation"
}
```

## Configuration

Edit `src/main/resources/application.yml` to customize:

```yaml
server:
  port: 8080            # Application port

ollama:
  base-url: http://localhost:11434  # Ollama server URL
  model: qwen2.5:14b                  # Model name
  timeout-seconds: 180            # Request timeout in seconds
```

## Testing

Run all tests:
```bash
mvn test
```

Run a specific test class:
```bash
mvn test -Dtest=ChatControllerTest
```

## Project Structure

```
src/main/java/com/aityutor/
├── AiTutorApplication.java          # Main application entry point
├── controller/
│   └── ChatController.java          # REST API endpoints
├── dto/
│   ├── ChatMessageRequest.java      # Request DTO
│   ├── ChatMessageResponse.java     # Response DTO
│   └── HealthResponse.java          # Health check DTO
└── service/
    ├── ChatService.java             # Business logic
    └── OllamaService.java           # Ollama/Qwen 2.5 14B integration

src/test/java/com/aityutor/
├── controller/
│   └── ChatControllerTest.java      # Controller integration tests
└── service/
    └── OllamaServiceTest.java       # Service unit tests
```

## Notes

- This is an MVP — no database, authentication, or conversation history tracking
- The LLM runs locally via Ollama, ensuring privacy and no API costs
- All responses are in English (the model is configured as an English coach)
- For production use, consider adding rate limiting, conversation persistence, and a proper frontend

Configuration can also be set with `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`, and `SERVER_PORT`. The default timeout is 180 seconds to allow the 14B model to load. If Ollama is already running, skip `ollama serve`. Health is healthy only when the configured model is installed.

## Mira web interface

Open http://localhost:8080 after starting the application. Choose a CEFR level and a practice topic, or type your own message. Mira returns a correction when needed, an explanation, and a follow-up question. The most recent 20 conversation turns are sent with each message for context.

Conversations persist in this browser's local storage. You can switch, export, and delete chats. Voice recording depends on browser support. Whisper transcription, Qwen inference, and Piper speech synthesis run locally. No user accounts or server-side conversation storage are provided; this release is intended for personal local use.

## Fully local voice (Whisper + Piper)

Speech recognition now uses faster-whisper `base.en` on the CPU; speech output uses Piper `en_US-lessac-medium`. Audio stays on this computer. Downloaded models and the virtual environment are excluded from Git.

First-time setup:
```bash
python3 -m venv .venv-voice
.venv-voice/bin/pip install -r voice/requirements.txt
.venv-voice/bin/python voice/download.py
```
Run the voice service in a separate terminal, alongside the Spring Boot app:
```bash
.venv-voice/bin/python -m uvicorn voice.server:app --host 127.0.0.1 --port 8091
```
In the UI, press **Speak**, grant microphone permission, and press **Stop recording** when finished. Review the transcription and send it. Enable **Read replies aloud** for Piper audio. Recordings stop automatically after 60 seconds and are not stored by the voice service. Voice requests are serialized to limit CPU usage. Both models are loaded at startup; after downloading, inference works offline. Chrome or another browser supporting MediaRecorder is required; microphone access requires localhost or HTTPS.

Piper's engine is GPL-3.0-or-later; review its terms before redistributing. The downloaded voice's license information is retained in `voice/models/en_US-lessac-medium.MODEL_CARD`. Whisper/faster-whisper use MIT licensing. These licenses are separate from this project's source code.
