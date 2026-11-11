package com.localfunding.auth.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class PasswordResetService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final String mailFrom;
    private final String frontendOrigin;

    public PasswordResetService(
            JdbcTemplate jdbc,
            PasswordEncoder encoder,
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${app.mail.from:}") String mailFrom,
            @Value("${app.frontend-origin:http://127.0.0.1:5173}") String frontendOrigin
    ) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
        this.frontendOrigin = frontendOrigin.replaceAll("/+$", "");
    }

    // 가입 여부를 노출하지 않는다. LOCAL 계정만 재설정할 수 있다.
    @Transactional
    public void requestReset(String emailInput) {
        String email = emailInput.trim().toLowerCase(Locale.ROOT);
        var sender = mailSender.getIfAvailable();
        if (sender == null || mailFrom.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "메일 발송 설정이 없습니다. 관리자에게 문의해주세요.");
        }
        List<Long> userIds = jdbc.queryForList("""
                SELECT id FROM users
                WHERE LOWER(email) = ? AND provider = 'LOCAL' AND password IS NOT NULL
                LIMIT 1
                """, Long.class, email);
        if (userIds.isEmpty()) return;
        Long userId = userIds.get(0);

        // 같은 계정의 메일 발송 요청을 60초당 1회로 제한한다.
        Integer recent = jdbc.queryForObject("""
                SELECT COUNT(*) FROM ax_password_reset_tokens
                WHERE user_id = ? AND created_at > DATE_SUB(CURRENT_TIMESTAMP(6), INTERVAL 60 SECOND)
                """, Integer.class, userId);
        if (recent != null && recent > 0) return;

        byte[] secret = new byte[32];
        RANDOM.nextBytes(secret);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
        String hash = sha256(raw);
        jdbc.update("""
                INSERT INTO ax_password_reset_tokens (user_id, token_hash, expires_at)
                VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL 30 MINUTE))
                """, userId, hash);

        // 링크에는 임의의 32바이트 토큰만 포함됩니다. 사용자 개인정보는 넣지 않습니다.
        String link = frontendOrigin + "/reset-password?token=" + raw;
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(email);
            helper.setSubject("[AX Studio] 비밀번호 재설정 안내");
            helper.setText("""
                    <div style="font-family:Arial,sans-serif;background:#fdfcfa;padding:32px 16px;color:#292625">
                      <div style="max-width:540px;margin:auto;background:#fff;border:1px solid #ebe1dc;border-radius:16px;padding:32px">
                        <h2 style="color:#a6533b;margin-top:0">AX Studio</h2>
                        <h1 style="font-size:24px;margin:22px 0">비밀번호 재설정</h1>
                        <p>AX Studio 계정의 비밀번호 변경 요청을 받았어요.</p>
                        <p>아래 버튼을 누르면 AX Studio 사이트에서 새 비밀번호를 설정할 수 있어요.</p>
                        <p style="text-align:center;margin:30px 0">
                          <a href="%s" style="background:#a6533b;color:#fff;text-decoration:none;padding:14px 28px;border-radius:9px;display:inline-block;font-weight:bold">새 비밀번호 설정하기</a>
                        </p>
                        <p style="font-size:13px;color:#736b66">이 링크는 30분 동안 유효하며 한 번만 사용할 수 있습니다.</p>
                        <p style="font-size:13px;color:#736b66">버튼이 열리지 않으면 다음 주소를 브라우저에 붙여넣어 주세요.</p>
                        <p style="font-size:12px;word-break:break-all"><a href="%s">%s</a></p>
                        <hr style="border:0;border-top:1px solid #eee;margin:28px 0"/>
                        <p style="font-size:12px;color:#888">요청한 적이 없다면 이 이메일을 무시해 주세요.</p>
                      </div>
                    </div>
                    """.formatted(link, link, link), true);
            sender.send(message);
        } catch (Exception ex) {
            // @Transactional: SMTP 전송 실패 시 토큰 저장도 롤백합니다.
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "메일 발송에 실패했습니다. SMTP 설정을 확인해주세요.");
        }
    }

    public boolean isValid(String raw) {
        if (!hasExpectedShape(raw)) return false;
        Integer valid = jdbc.queryForObject("""
                SELECT COUNT(*) FROM ax_password_reset_tokens
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP(6)
                """, Integer.class, sha256(raw));
        return valid != null && valid > 0;
    }

    @Transactional
    public void confirm(String raw, String password) {
        if (!hasExpectedShape(raw)) throw invalidToken();
        if (password == null || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "비밀번호는 8자 이상, UTF-8 기준 72바이트 이하여야 합니다.");
        }
        String hash = sha256(raw);
        List<Long> owners = jdbc.queryForList("""
                SELECT user_id FROM ax_password_reset_tokens
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP(6)
                FOR UPDATE
                """, Long.class, hash);
        if (owners.isEmpty()) throw invalidToken();
        Long userId = owners.get(0);
        int updated = jdbc.update("""
                UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND provider = 'LOCAL'
                """, encoder.encode(password), userId);
        if (updated != 1) throw invalidToken();
        // 성공 후 그 사용자의 모든 재설정 링크를 재사용할 수 없도록 한다.
        jdbc.update("""
                UPDATE ax_password_reset_tokens
                SET used_at = CURRENT_TIMESTAMP(6)
                WHERE user_id = ? AND used_at IS NULL
                """, userId);
    }

    private static boolean hasExpectedShape(String raw) {
        return raw != null && raw.matches("[A-Za-z0-9_-]{43}");
    }

    private static ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "재설정 링크가 유효하지 않거나 만료되었습니다. 다시 요청해주세요.");
    }

    private static String sha256(String value) {
        try {
            byte[] bytes = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (java.security.NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 지원이 필요합니다.", ex);
        }
    }
}
