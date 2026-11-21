# Mira — local AI English tutor

Practice English with a conversational coach that runs on your computer. Mira combines **Qwen 2.5 14B**, **Whisper**, and **Piper** with a responsive web interface, a writing-level assessment, and a personal learning roadmap.

## What you can do

- Chat about everyday life, travel, work, and ideas at a chosen CEFR level (A1–C2).
- Receive grammar corrections, short explanations, and natural follow-up questions.
- Record your voice, review a local Whisper transcription, and listen to Piper replies.
- Answer three multiple-choice questions and two short writing prompts to get a provisional writing-level estimate, strengths, focus areas, and four personalized practice milestones.
- Launch a conversation directly from a roadmap task and mark milestones as practiced.
- Earn 10 XP per successful coaching exchange, plus 25 XP when you reach five exchanges in a local calendar day.
- Track a daily practice quest, consecutive-day streaks, and activity badges.
- Save, switch, export, and delete conversations in your browser.

**Assessment limits:** This is an AI estimate based on short writing samples, not a certified CEFR test. It does not evaluate listening or pronunciation. Milestone completion is self-reported; XP measures activity, not proficiency. Retaking an assessment creates a new roadmap and keeps previous level estimates for comparison.

## Architecture

```text
Browser UI → Spring Boot (8080) → Ollama (11434) → Qwen
                              → Python voice service (8091)
                                  ├─ faster-whisper base.en → text
                                  └─ Piper lessac-medium → WAV audio
```

The backend serves the HTML/CSS/JavaScript UI. The voice service loads both speech models once and serializes voice requests. No paid API key is needed.

## Requirements

- JDK 17+ and Maven 3.8+ (Java 17 or 21 recommended).
- Ollama and enough memory/disk for `qwen2.5:14b`; the installed quantized model is approximately 9 GB. Runtime memory needs depend on context and other running models.
- Python with compatible binary wheels for the voice dependencies. This project was tested with Python 3.14 on Apple Silicon; exact installed versions are in `voice/requirements.lock.txt`.
- A browser supporting MediaRecorder and microphone permissions. Recording requires localhost or HTTPS.
- Internet for the initial dependency/model downloads; inference runs locally afterward.

## Quick start

Run all commands from the repository root.

### 1. Prepare Ollama

Install [Ollama](https://ollama.com), then:

```bash
ollama pull qwen2.5:14b
ollama serve
```

If Ollama is already running, skip `ollama serve`.

### 2. Prepare local voice

```bash
python3 -m venv .venv-voice
.venv-voice/bin/python -m pip install -r voice/requirements.txt
.venv-voice/bin/python voice/download.py
```

The downloader saves Whisper `base.en`, Piper `en_US-lessac-medium`, and the voice model card under `voice/models/`. Models and the virtual environment are ignored by Git. No separate system FFmpeg installation is required; decoding uses PyAV. `av<19` is required for compatibility with the installed faster-whisper API.

For the exact dependency versions used during development, use `-r voice/requirements.lock.txt` instead. Binary wheel availability can differ by OS and Python version.

### 3. Start the voice service

In its own terminal:

```bash
.venv-voice/bin/python -m uvicorn voice.server:app --host 127.0.0.1 --port 8091
```

Wait for startup to complete before using voice features.

### 4. Start the app

In another terminal:

```bash
mvn spring-boot:run
```

Open **[http://localhost:8080](http://localhost:8080)**.

Alternatively, build and run the JAR:

```bash
mvn clean package
java -jar target/ai-tutor-0.0.1-SNAPSHOT.jar
```

Stop a service with Ctrl+C in its terminal. Ollama, the backend, and the voice service must be running for the full experience. Text chat and assessment work without the voice service.

## Learning flow

1. Select **Find my level & build a roadmap**.
2. Describe your goal and answer three multiple-choice questions and two short writing prompts in your own English. Answers are saved as a browser-local draft.
3. Review the estimated writing level, evidence, and focus areas.
4. Choose **Practice this skill** on a milestone to start a conversation at your estimated level.
5. Complete five coaching exchanges for the daily quest. Return on consecutive days to build a streak.
6. Mark practiced milestones and retake the assessment later to compare estimates. A level increase is not guaranteed.

Badges recognize a first exchange, a completed assessment, a three-day streak, and four practiced roadmap milestones. They are motivational markers, not qualifications.

## Voice controls

Click **Speak**, grant microphone permission, and click **Stop recording** when finished. Recordings stop after 60 seconds. Review the transcript and press **Send**. Enable **Read replies aloud** to hear replies synthesized by Piper. Browser playback permissions can prevent automatic audio; the text reply remains saved.

## Hands-free voice dialogue

Open the **Voice room** tab, then click **Start voice dialogue** and allow microphone access. Speak naturally: after approximately 1.8 seconds of silence, Mira sends the recording to local Whisper, submits the transcript to Qwen, and speaks the reply using Piper. Listening resumes only after playback finishes, so Mira does not intentionally record its own answer. The transcript and coaching response remain visible and are saved in the conversation.

Click **End voice dialogue** at any time to release the microphone and stop playback. A model request already in progress may finish and save its text, but it will not start new speech or recording after stopping. Silence without speech ends listening after 15 seconds; recordings are capped at 60 seconds. The pause detector uses a fixed audio threshold; background noise or very quiet speech can affect it. Headphones help in noisy environments. This mode does not support interrupting Mira by speaking over playback. Audio/playback failures stop the loop and show a status message.

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | Web app port |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama address |
| `OLLAMA_MODEL` | `qwen2.5:14b` | Installed chat/assessment model |
| `OLLAMA_CONTEXT_SIZE` | `16384` | Context tokens; larger values need more memory |
| `OLLAMA_KEEP_ALIVE` | `2m` | Idle model residency after a request |
| `OLLAMA_TIMEOUT_SECONDS` | `180` | Model request timeout |
| `VOICE_BASE_URL` | `http://127.0.0.1:8091` | Local voice service address (Spring property `voice.base-url`) |

Example:

```bash
OLLAMA_TIMEOUT_SECONDS=240 mvn spring-boot:run
```

The current browser model-request timeout is 190 seconds, so increasing the backend timeout beyond that also requires adjusting the frontend timeout.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/chat/health` | Check Ollama and installed model |
| POST | `/api/chat/message` | Coaching feedback |
| POST | `/api/learning/assess` | Estimate writing level and generate roadmap |
| GET | `/api/voice/health` | Check loaded speech models |
| POST | `/api/voice/transcribe` | Raw recorded audio → `{ "text": "..." }` |
| POST | `/api/voice/synthesize` | `{ "text": "..." }` → WAV audio |

Chat example:

```bash
curl http://localhost:8080/api/chat/message \
  -H 'Content-Type: application/json' \
  -d '{"userMessage":"I goed to the store yesterday","level":"A2","topic":"Everyday life","history":[]}'
```

Response fields: `correction` (string or null), `feedback`, and `followUpQuestion`. The UI sends up to 20 recent turns as `history` (`role` and `content`). `conversationId` is optional metadata; the backend does not persist sessions.

Assessment input contains a `goal` (up to 200 characters) and exactly five nonempty `answers` (three labeled quiz selections followed by two writing samples) (up to 2,000 characters each), in the order shown in the assessment UI. Its response contains `level`, `summary`, `strengths`, `focusAreas`, and four `roadmap` entries with `title`, `objective`, and `task`.

Limits include 4,000 characters per chat message, 10 MB per audio request, and 4,000 characters per speech synthesis text. Invalid model assessment output returns 502; model timeouts return 504. Voice failures currently return a generic 503 from the proxy.

## Data and privacy

- Chats live in browser local storage under `mira.chats`; learning progress, drafts, and assessments use `mira.learning`.
- Data is specific to the browser and origin. There is no account, cloud sync, or server-side learning database. Clearing site data removes it.
- Conversation export downloads a text copy; it does not include learning progress. Deleting a chat does not reset earned XP.
- Audio is processed in memory by the voice service; it is not intentionally saved as recordings.
- Learner content is sent to the configured Ollama server. Existing backend logs can include conversation text and model output; treat logs as private.
- Google Fonts are loaded by the stylesheet when available; typography falls back to system fonts offline.
- `.gitignore` excludes models, environments, logs, common secret files, and local IDE settings. Review files before publishing; ignore rules are not a secret scanner.

This is a personal local application without authentication or rate limiting. Do not expose its ports publicly without adding appropriate access controls. Keep the Python service bound to loopback.

## Development and tests

```bash
mvn test
node --check src/main/resources/static/app.js
node --check src/main/resources/static/learning.js
```

Java tests use mocked dependencies and do not require downloading models. A live smoke test should separately verify chat, assessment, speech generation, and transcription with services running.

```text
src/main/java/com/aityutor/   Controllers, DTOs, Ollama integration
src/main/resources/static/  Chat UI and learning dashboard
src/test/                   Backend tests
voice/                      Python speech service, downloader, dependencies
openspec/                   Original design/specification history
```

## Troubleshooting

- **Model unavailable:** check `ollama list` and `/api/chat/health`; the configured model must be installed.
- **Slow first reply:** allow time for Qwen to load; close other memory-heavy models/apps.
- **Voice unavailable:** check the Python terminal and `/api/voice/health`. Wait for both models to load.
- **Microphone unavailable:** allow browser microphone permission and use localhost or HTTPS.
- **No speech detected:** speak clearly, stop recording, and retry; transcription can make mistakes.
- **Assessment failed:** answers remain in the local draft. Check Ollama, then retry; generated output is validated before use.

## Model and dependency licenses

Whisper/faster-whisper use MIT licensing. The current Piper engine uses GPL-3.0-or-later; voice models have separate terms in their model cards. The voice downloader retains the Lessac model card locally. Check upstream licenses, including the selected Qwen model, before distributing a product. This repository does not grant additional rights over downloaded models or dependencies.

## Possible next steps

Server-side profiles and backups, structured grammar exercises, vocabulary review with spaced repetition, listening exercises, and a broader validated assessment can build on this local release. Pronunciation scoring and certified proficiency measurement are not implemented.

## Memory usage

The app explicitly requests a 16,384-token context and at most 1,024 output tokens. Chat context includes the last twenty turns, with up to 2,000 characters per turn and a 24,000-character total history budget. Long conversations can lose older detail. Assessment inputs near their maximum size can exceed the default context; prefer concise answers or increase `OLLAMA_CONTEXT_SIZE` if needed. Qwen unloads after two idle minutes, so the next reply may need to load the model again. Set `OLLAMA_KEEP_ALIVE=0` to unload after every request at the cost of slower repeated turns.

Qwen 14B still requires substantial unified memory; reducing context does not remove the model weights. Whisper and Piper are much smaller, but remain loaded while the Python voice service is running. Stop that service when voice is not needed.

## Learner profile and daily metrics

Open **My profile** to edit your display name, optional native language, English learning goal, target CEFR level, and personal daily exchange goal. Saving the goal also updates the goal used by the next assessment. The measured writing estimate stays separate from your chosen target.

The dashboard shows today's successful coaching exchanges, earned XP, approximate active minutes, hands-free voice exchanges, total practice days, roadmap completion, and seven days of activity. Active time counts visible-page intervals after interaction or during voice dialogue, sampled every 15 seconds. Time and voice tracking start with this feature; historical exchange counts use existing learning data. Browser sleep is capped to avoid counting long inactive intervals. Multiple open app tabs can double-count activity time; use one tab for consistent metrics. Personal daily goals do not change the existing five-exchange XP bonus.

Profile settings use local storage key `mira.profile`; time/voice metrics use `mira.metrics`. These are browser-local personal profiles, not authenticated accounts. Clearing site data removes them. Native language is stored for reference and is not currently used to change tutor responses.

## Connected learner reports

The assessment goal and profile goal synchronize in both directions. Each coaching request includes that goal and the latest estimated writing level/focus areas to personalize practice. The profile displays the report summary, strengths, focus areas, roadmap, goal, and update date.

After three conversations each contain at least three new successful exchanges since the last report, the app requests a review using recent learner-only text and the previous report. Automatic reviews run after a turn in text mode, outside active voice dialogue. You can also select **Refresh learning report** in the profile when eligible. Previous level estimates are retained; a refreshed roadmap resets its self-reported milestone checkboxes. Failed reviews preserve the previous report and can be retried. Reports remain browser-local, and updates are provisional writing estimates, not certified progress measurements.

## Start page

Mira opens on a home screen with entry points for text practice, the voice room, your profile, and the level assessment. It shows your saved XP, practice days, daily exchanges, and estimated writing level when available. Use the top navigation to open **Home**, **Text practice**, **Voice room**, or **My profile** from any page. Use **Home** or the Mira logo to return; returning home ends active voice dialogue.

## Voice selection

Open **My profile → Voice & speaking speed**, then use **Mira’s voice** to choose Lessac, Amy, or Alba (female voices), or Alan, Joe, or Ryan (male voices). Accent labels identify American/British English. **Preview voice** plays a sample; your selection is saved in `mira.voice` and applies to both read-aloud replies and voice dialogue. Choose **Speaking speed** from 0.75× to 1.5×; this saves in `mira.speechRate` and applies to previews, read-aloud replies, and voice dialogue. Run `voice/download.py` to download all six voice models and their individual model cards. Only one Piper voice is kept loaded at a time; switching may cause a brief loading delay. Models stay excluded from Git.

## Reliability and learning improvements

The profile now includes a full versioned JSON backup/restore tool, covering conversations, drafts, learning reports, profile, activity, voice selection, and the corrections journal. Restore replaces local data after validation and confirmation; download your current backup first. Backups contain private learner text. Automated format tests run with `node --test tests/backup.test.cjs`.

The corrections journal captures new suggested corrections and lets you ask Mira for a related exercise or mark an unhelpful correction. These are AI suggestions, not verified mastery scores. Scheduled spaced repetition and automatic exercise grading are not implemented yet.

Chat drafts survive reloads and failed requests. Normal read-aloud runs separately from the chat request; Stop audio cancels playback/synthesis on the client. The home page offers a shortcut to continue the current/last restored conversation. Voice proxy errors distinguish invalid recordings, missing models, and service failures.

## Session recaps and scheduled review

Use **Finish session** after an exchange to save a recap of the conversation: completed replies, recent suggested corrections, and the last follow-up as a possible next topic. The recap is based on recorded messages, not a generated proficiency score. It stays with the conversation and is included in full backups. Repeating Finish updates the same recap without awarding extra XP.

In the profile corrections journal, **Review from memory** lets you rewrite your original sentence before revealing the suggestion. Choose **Try again in 10 minutes** or **I remembered it** to schedule the next review. Remembered ratings advance through 3, 7, 14, and 30 days; these are self-reported review intervals, not automatic mastery grades. Dismissed suggestions are excluded. Up to 30 entries are displayed with due items first. No background notifications are sent.

## Natural conversation

Mira keeps spoken replies brief, follows details from the recent conversation, and offers observations or perspectives alongside one relevant question. Roleplays stay in character and can include small twists. Continuity uses up to the last 20 messages in the current chat; there is no cross-chat memory.

Grammar suggestions appear after the conversational reply in **A little English tip**. Expand it to see your original sentence, the suggested correction, and a short explanation. The explanation is also saved with new corrections in the journal. Read-aloud and hands-free dialogue speak only the conversational response and follow-up question. Existing chats remain readable. Conversation style is model-generated, so phrasing and correction quality can vary.
