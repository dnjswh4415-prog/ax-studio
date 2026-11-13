package com.localfunding.ax.service;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AxCoachOpenAiTest {
    private final JsonMapper mapper = JsonMapper.builder().build();
    private HttpServer server;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    @Test
    void streamsTextAndReturnsUsageWithConversationContext() throws IOException {
        var request = new AtomicReference<String>();
        var authorization = new AtomicReference<String>();
        server.createContext("/v1/responses", exchange -> {
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            request.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            exchange.getResponseHeaders().set("Content-Type", "text/event-stream");
            exchange.sendResponseHeaders(200, 0);
            try (var stream = exchange.getResponseBody()) {
                stream.write("""
                        data: {"type":"response.output_text.delta","delta":"설명"}

                        data: {"type":"response.output_text.delta","delta":"과 예시"}

                        data: {"type":"response.completed","response":{"model":"test-version","usage":{"input_tokens":20,"output_tokens":5}}}

                        """.getBytes(StandardCharsets.UTF_8));
            }
        });
        var deltas = new ArrayList<String>();
        var previous = new AxCoachHistory.Message(1, "assistant", "이전 조언", "test", 12, 4, null);
        var result = client().generate("{\"screen\":\"product\"}", List.of(previous), "더 구체적으로?", deltas::add);

        assertEquals(List.of("설명", "과 예시"), deltas);
        assertEquals(new AxCoachOpenAi.Reply("설명과 예시", "test-version", 20, 5), result);
        assertEquals("Bearer test-key", authorization.get());
        var body = mapper.readTree(request.get());
        assertFalse(body.path("store").asBoolean());
        assertTrue(body.path("stream").asBoolean());
        assertEquals("이전 조언", body.path("input").path(1).path("content").asText());
        assertEquals("더 구체적으로?", body.path("input").path(2).path("content").asText());
    }

    @Test
    void rejectsAnInterruptedAnswer() {
        server.createContext("/v1/responses", exchange -> {
            exchange.getRequestBody().readAllBytes();
            exchange.getResponseHeaders().set("Content-Type", "text/event-stream");
            exchange.sendResponseHeaders(200, 0);
            try (var stream = exchange.getResponseBody()) {
                stream.write("data: {\"type\":\"response.output_text.delta\",\"delta\":\"일부\"}\n\n"
                        .getBytes(StandardCharsets.UTF_8));
            }
        });
        var deltas = new ArrayList<String>();
        var error = assertThrows(ResponseStatusException.class,
                () -> client().generate("{}", List.of(), "질문", deltas::add));
        assertEquals(List.of("일부"), deltas);
        assertEquals(HttpStatus.BAD_GATEWAY, error.getStatusCode());
    }

    private AxCoachOpenAi client() {
        URI endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/responses");
        return new AxCoachOpenAi(mapper, "test-key", "test-model", endpoint, 2000);
    }
}
