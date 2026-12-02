package com.klassroom;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "klassroom.seed.enabled=false")
class ChatWebSocketTest {
    @LocalServerPort int port;
    @Autowired TestRestTemplate rest;
    @Autowired ObjectMapper mapper;

    private String post(String path, String token, String body) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) h.setBearerAuth(token);
        return rest.postForObject(path, new HttpEntity<>(body, h), String.class);
    }

    private String register(String email, String role) {
        return JsonPath.read(post("/api/auth/register", null,
            "{\"name\":\"" + email + "\",\"email\":\"" + email + "\",\"password\":\"password123\",\"role\":\"" + role + "\"}"), "$.token");
    }

    private StompSession connect(String token) throws Exception {
        WebSocketStompClient client = new WebSocketStompClient(new StandardWebSocketClient());
        MappingJackson2MessageConverter conv = new MappingJackson2MessageConverter();
        conv.setObjectMapper(mapper);
        client.setMessageConverter(conv);
        StompHeaders headers = new StompHeaders();
        if (token != null) headers.add("Authorization", "Bearer " + token);
        return client.connectAsync("ws://localhost:" + port + "/ws", new WebSocketHttpHeaders(), headers,
            new StompSessionHandlerAdapter() {}).get(5, TimeUnit.SECONDS);
    }

    @Test
    @SuppressWarnings("unchecked")
    void membersExchangeMessagesInRealTime() throws Exception {
        String teacher = register("wt@test.dev", "TEACHER");
        String student = register("ws@test.dev", "STUDENT");
        String course = post("/api/courses", teacher, "{\"title\":\"Chat\"}");
        int courseId = JsonPath.read(course, "$.id");
        post("/api/courses/join", student, "{\"joinCode\":\"" + JsonPath.read(course, "$.joinCode") + "\"}");

        BlockingQueue<Map<String, Object>> inbox = new LinkedBlockingQueue<>();
        StompSession studentWs = connect(student);
        studentWs.subscribe("/topic/courses/" + courseId + "/chat", new StompFrameHandler() {
            public Type getPayloadType(StompHeaders h) { return Map.class; }
            public void handleFrame(StompHeaders h, Object payload) { inbox.add((Map<String, Object>) payload); }
        });
        Thread.sleep(300); // deja que la suscripción se registre

        StompSession teacherWs = connect(teacher);
        teacherWs.send("/app/courses/" + courseId + "/chat", Map.of("content", "Hola clase"));

        Map<String, Object> event = inbox.poll(5, TimeUnit.SECONDS);
        assertThat(event).isNotNull();
        assertThat(event.get("type")).isEqualTo("CREATED");
        Map<String, Object> msg = (Map<String, Object>) event.get("message");
        assertThat(msg.get("content")).isEqualTo("Hola clase");
        assertThat(msg.get("senderName")).isEqualTo("wt@test.dev");

        // Presencia: el alumno conectado figura "en línea" para los miembros del curso.
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(teacher);
        String online = rest.exchange("/api/courses/" + courseId + "/online", org.springframework.http.HttpMethod.GET,
            new HttpEntity<>(h), String.class).getBody();
        assertThat(online).contains(String.valueOf((Integer) JsonPath.read(
            rest.exchange("/api/me", org.springframework.http.HttpMethod.GET, new HttpEntity<>(h), String.class).getBody(), "$.id")));

        // "X está escribiendo…" llega a los demás miembros.
        BlockingQueue<Map<String, Object>> typing = new LinkedBlockingQueue<>();
        studentWs.subscribe("/topic/courses/" + courseId + "/typing", new StompFrameHandler() {
            public Type getPayloadType(StompHeaders hh) { return Map.class; }
            public void handleFrame(StompHeaders hh, Object payload) { typing.add((Map<String, Object>) payload); }
        });
        Thread.sleep(300);
        teacherWs.send("/app/courses/" + courseId + "/typing", "");
        assertThat(typing.poll(5, TimeUnit.SECONDS)).isNotNull();
    }

    @Test
    void connectionWithoutValidTokenIsRejected() {
        org.junit.jupiter.api.Assertions.assertThrows(Exception.class, () -> {
            StompSession s = connect(null);
            // si el CONNECT fue aceptado a nivel de transporte, la sesión debe cerrarse enseguida
            Thread.sleep(500);
            if (s.isConnected()) throw new AssertionError("no debería estar conectado");
            throw new IllegalStateException("rechazado");
        });
    }
}
