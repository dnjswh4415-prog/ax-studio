package com.localfunding.auth.controller;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import com.localfunding.auth.dto.LoginResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import java.util.Base64;

@Component
@RequiredArgsConstructor
public class OAuthPopupResponse {
    private final ObjectMapper objectMapper;

    // React 로그인 팝업의 부모창 출처와 정확히 일치해야 합니다.
    @Value("${app.frontend-origin:http://127.0.0.1:5173}")
    private String frontendOrigin;

    public ResponseEntity<String> success(String provider, LoginResponse response) {
        try {
            byte[] jsonBytes = objectMapper.writeValueAsBytes(response);
            String encodedPayload = Base64.getEncoder().encodeToString(jsonBytes);
            String safePayload = objectMapper.writeValueAsString(encodedPayload);
            String safeProvider = objectMapper.writeValueAsString(provider);
            String safeOrigin = objectMapper.writeValueAsString(frontendOrigin);

            String html = """
                    <!DOCTYPE html>
                    <html lang="ko">
                    <head>
                        <meta charset="UTF-8">
                        <title>AX Studio 로그인 완료</title>
                    </head>
                    <body>
                        <p>AX Studio 로그인을 처리하고 있습니다.</p>
                        <script>
                        (() => {
                            const encoded = %s;
                            const provider = %s;
                            const frontendOrigin = %s;
                            const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
                            const loginResponse = JSON.parse(new TextDecoder().decode(bytes));
                            if (window.opener && !window.opener.closed) {
                                window.opener.postMessage({
                                    type: 'AX_OAUTH_SUCCESS',
                                    provider: provider,
                                    payload: loginResponse
                                }, frontendOrigin);
                                window.close();
                            } else {
                                document.body.textContent = '로그인 창을 다시 열어주세요.';
                            }
                        })();
                        </script>
                    </body>
                    </html>
                    """.formatted(safePayload, safeProvider, safeOrigin);

            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_HTML)
                    .header("Cache-Control", "no-store")
                    .header("Referrer-Policy", "no-referrer")
                    .header("X-Content-Type-Options", "nosniff")
                    .body(html);
        } catch (JacksonException e) {
            throw new IllegalStateException("OAuth 로그인 결과 생성에 실패했습니다.", e);
        }
    }
}
