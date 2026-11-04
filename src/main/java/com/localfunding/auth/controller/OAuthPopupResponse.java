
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

    // React 프런트엔드 주소
    @Value("${app.frontend-origin:http://localhost:5173}")
    private String frontendOrigin;

    /**
     * 카카오 / 네이버 로그인 성공 후
     * 팝업에서 React 프런트엔드로 JWT 전달
     */
    public ResponseEntity<String> success(
            String provider,
            LoginResponse response
    ) {

        try {

            // 1. 로그인 결과를 JSON으로 변환
            byte[] jsonBytes =
                    objectMapper.writeValueAsBytes(response);

            // 2. HTML 내부에서 전달하기 위해 Base64 인코딩
            String encodedPayload =
                    Base64.getEncoder()
                            .encodeToString(jsonBytes);

            // 3. JavaScript 문자열 리터럴 생성
            String safePayload =
                    objectMapper.writeValueAsString(
                            encodedPayload
                    );

            String safeProvider =
                    objectMapper.writeValueAsString(
                            provider
                    );

            String safeOrigin =
                    objectMapper.writeValueAsString(
                            frontendOrigin
                    );

            // 4. OAuth 콜백 응답 HTML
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

                            // Base64 → JSON
                            const bytes = Uint8Array.from(
                                atob(encoded),
                                c => c.charCodeAt(0)
                            );

                            const json = new TextDecoder()
                                .decode(bytes);

                            const loginResponse = JSON.parse(json);

                            // React 프런트엔드로 로그인 결과 전달
                            if (
                                window.opener &&
                                !window.opener.closed
                            ) {

                                window.opener.postMessage(
                                    {
                                        type: 'AX_OAUTH_SUCCESS',
                                        provider: provider,
                                        payload: loginResponse
                                    },
                                    frontendOrigin
                                );

                                window.close();

                            } else {

                                document.body.textContent =
                                    '로그인 창을 다시 열어주세요.';

                            }

                        })();
                        </script>
                    </body>
                    </html>
                    """.formatted(
                    safePayload,
                    safeProvider,
                    safeOrigin
            );

            // 5. HTML 응답 반환
            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_HTML)
                    .header(
                            "Cache-Control",
                            "no-store"
                    )
                    .header(
                            "Referrer-Policy",
                            "no-referrer"
                    )
                    .header(
                            "X-Content-Type-Options",
                            "nosniff"
                    )
                    .body(html);

        } catch (JacksonException e) {
            throw new IllegalStateException(
                    "OAuth 로그인 결과 생성에 실패했습니다.", e
            );
        }
    }
}
