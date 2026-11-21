package com.aityutor.controller;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

@RestController
@RequestMapping("/api/voice")
public class VoiceController {
    private final RestTemplate client;
    private final String base;
    public VoiceController(@Value("${voice.base-url:http://127.0.0.1:8091}") String base) {
        this.base = base;
        client = new RestTemplateBuilder().setConnectTimeout(Duration.ofSeconds(3))
                .setReadTimeout(Duration.ofSeconds(120)).build();
    }
    @GetMapping("/health")
    public ResponseEntity<byte[]> health() { return forward("/health", HttpMethod.GET, null, MediaType.APPLICATION_JSON); }
    @PostMapping("/transcribe")
    public ResponseEntity<byte[]> transcribe(@RequestBody byte[] audio) {
        if (audio.length == 0 || audio.length > 10 * 1024 * 1024) return ResponseEntity.badRequest().build();
        return forward("/transcribe", HttpMethod.POST, audio, MediaType.APPLICATION_OCTET_STREAM);
    }
    @PostMapping(value = "/synthesize", consumes = "application/json")
    public ResponseEntity<byte[]> synthesize(@RequestBody byte[] text) {
        if (text.length > 24000) return ResponseEntity.badRequest().build();
        return forward("/synthesize", HttpMethod.POST, text, MediaType.APPLICATION_JSON);
    }
    private ResponseEntity<byte[]> forward(String path, HttpMethod method, byte[] body, MediaType type) {
        try {
            HttpHeaders headers = new HttpHeaders(); headers.setContentType(type);
            ResponseEntity<byte[]> result = client.exchange(base + path, method, new HttpEntity<>(body, headers), byte[].class);
            return ResponseEntity.ok().contentType(result.getHeaders().getContentType() == null ? type : result.getHeaders().getContentType())
                    .cacheControl(CacheControl.noStore()).body(result.getBody());
        } catch (org.springframework.web.client.HttpStatusCodeException e) {
            String message = switch(e.getStatusCode().value()) {
                case 400 -> "Invalid voice request. Check your text or selected voice.";
                case 422 -> "Could not decode the recording. Please record again.";
                case 503 -> "Selected voice is not installed. Run the voice downloader.";
                default -> "Speech processing failed. Please try again.";
            };
            return ResponseEntity.status(e.getStatusCode()).contentType(MediaType.APPLICATION_JSON)
                    .body(("{\"error\":\""+message+"\"}").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        } catch (Exception e) {
            return ResponseEntity.status(503).contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Local voice service is unavailable. Start the voice server and try again.\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
    }
}
