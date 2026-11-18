package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.Iterator;
import java.util.List;

/**
 * Encodes one verified product photograph directly in the Gateway request.
 * This avoids ngrok/free-plan interstitial pages and the provider downloading an HTML page.
 * The video Gateway reference permits data:image/jpeg;base64 URLs in input_urls.
 */
public final class AxOmniImageEncoder {
    private AxOmniImageEncoder() {}

    private static final long MAX_INPUT_BYTES = 8_000_000;
    private static final int MAX_EDGE = 1600;
    private static final long MAX_SOURCE_PIXELS = 24_000_000L;
    private static final int MAX_OUTPUT_BYTES = 4_000_000;

    public static String encode(MultipartFile photo) {
        if (photo == null || photo.isEmpty() || photo.getSize() > MAX_INPUT_BYTES) {
            throw bad("대표 사진은 8MB 이하 JPG 또는 PNG 파일이어야 합니다.");
        }
        String mime = photo.getContentType();
        if (!List.of("image/jpeg", "image/png").contains(mime)) {
            throw bad("대표 사진은 JPG 또는 PNG만 지원합니다.");
        }
        try {
            byte[] original = photo.getBytes();
            if (original.length > MAX_INPUT_BYTES) throw bad("이미지는 8MB 이하여야 합니다.");
            try (ImageInputStream source = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
                if (source == null) throw bad("이미지를 읽을 수 없습니다.");
                Iterator<ImageReader> readers = ImageIO.getImageReaders(source);
                if (!readers.hasNext()) throw bad("지원하지 않는 이미지 파일입니다.");
                ImageReader reader = readers.next();
                try {
                    reader.setInput(source, true, true);
                    String format = reader.getFormatName().toLowerCase();
                    if (!("jpeg".equals(format) || "jpg".equals(format) || "png".equals(format)))
                        throw bad("JPG 또는 PNG만 지원합니다.");
                    if ("image/png".equals(mime) && !"png".equals(format))
                        throw bad("이미지 확장자 및 실제 형식을 확인해주세요.");
                    if ("image/jpeg".equals(mime) && !("jpeg".equals(format) || "jpg".equals(format)))
                        throw bad("이미지 확장자 및 실제 형식을 확인해주세요.");
                    int width = reader.getWidth(0), height = reader.getHeight(0);
                    if (width < 1 || height < 1 || (long) width * height > MAX_SOURCE_PIXELS)
                        throw bad("너무 큰 이미지입니다. 2,400만 픽셀 이하로 줄여주세요.");

                    BufferedImage decoded = reader.read(0);
                    if (decoded == null) throw bad("이미지를 해석할 수 없습니다.");
                    double ratio = Math.min(1.0, (double) MAX_EDGE / Math.max(width, height));
                    int newWidth = Math.max(1, (int) Math.round(width * ratio));
                    int newHeight = Math.max(1, (int) Math.round(height * ratio));

                    // JPEG output guarantees 3 channels, removes metadata, and flattens PNG alpha on white.
                    BufferedImage normalized = new BufferedImage(newWidth, newHeight, BufferedImage.TYPE_INT_RGB);
                    Graphics2D graphics = normalized.createGraphics();
                    try {
                        graphics.setColor(Color.WHITE);
                        graphics.fillRect(0, 0, newWidth, newHeight);
                        graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION,
                                RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                        graphics.drawImage(decoded, 0, 0, newWidth, newHeight, null);
                    } finally {
                        graphics.dispose();
                    }

                    ByteArrayOutputStream output = new ByteArrayOutputStream();
                    if (!ImageIO.write(normalized, "jpeg", output))
                        throw bad("이미지 JPEG 변환에 실패했습니다.");
                    byte[] jpeg = output.toByteArray();
                    if (jpeg.length < 16 || jpeg.length > MAX_OUTPUT_BYTES)
                        throw bad("변환된 이미지 용량이 너무 큽니다. 다른 사진을 사용해주세요.");
                    return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(jpeg);
                } finally {
                    reader.dispose();
                }
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException | IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "이미지 파일을 해석하지 못했습니다. JPG 또는 PNG로 다시 저장한 후 선택해주세요.", ex);
        }
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
