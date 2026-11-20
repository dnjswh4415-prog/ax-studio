package com.localfunding.instagram;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

@Component
public class InstagramTokenCipher {
    private final String encodedKey;
    private final SecureRandom random = new SecureRandom();

    public InstagramTokenCipher(@Value("${instagram.token-encryption-key:}") String key) { this.encodedKey = key; }

    public void validate() { key(); }

    public String encrypt(String value, String identity) {
        byte[] iv = new byte[12];
        random.nextBytes(iv);
        byte[] encrypted = crypt(Cipher.ENCRYPT_MODE, iv, value.getBytes(StandardCharsets.UTF_8), identity);
        return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + encrypted.length).put(iv).put(encrypted).array());
    }

    public String decrypt(String value, String identity) {
        try {
            byte[] data = Base64.getDecoder().decode(value);
            if (data.length < 29) throw new IllegalArgumentException();
            return new String(crypt(Cipher.DECRYPT_MODE, Arrays.copyOf(data, 12),
                    Arrays.copyOfRange(data, 12, data.length), identity), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE, "Instagram 연결 토큰을 읽지 못했습니다.");
        }
    }

    private byte[] crypt(int mode, byte[] iv, byte[] input, String identity) {
        try {
            var cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, key(), new GCMParameterSpec(128, iv));
            cipher.updateAAD(identity.getBytes(StandardCharsets.UTF_8));
            return cipher.doFinal(input);
        } catch (GeneralSecurityException ex) {
            throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE, "Instagram 연결 토큰을 읽지 못했습니다.");
        }
    }

    private SecretKeySpec key() {
        try {
            byte[] decoded = Base64.getDecoder().decode(encodedKey);
            if (decoded.length == 32) return new SecretKeySpec(decoded, "AES");
        } catch (IllegalArgumentException ignored) { }
        throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE,
                "INSTAGRAM_TOKEN_ENCRYPTION_KEY에 32바이트 Base64 키를 설정해주세요.");
    }
}
