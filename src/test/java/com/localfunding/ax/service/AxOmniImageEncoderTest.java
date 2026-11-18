package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class AxOmniImageEncoderTest {
    @Test
    void pngBecomesValidInlineJpeg() throws Exception {
        BufferedImage png = new BufferedImage(120, 80, BufferedImage.TYPE_INT_ARGB);
        png.setRGB(10, 10, 0x80FF0000);
        ByteArrayOutputStream raw = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(png, "png", raw));
        MockMultipartFile file = new MockMultipartFile("photo", "product.png",
                "image/png", raw.toByteArray());

        String dataUrl = AxOmniImageEncoder.encode(file);
        assertTrue(dataUrl.startsWith("data:image/jpeg;base64,"));

        byte[] decoded = Base64.getDecoder().decode(
                dataUrl.substring("data:image/jpeg;base64,".length()));
        assertEquals((byte) 0xFF, decoded[0]);
        assertEquals((byte) 0xD8, decoded[1]);
        BufferedImage jpeg = ImageIO.read(new ByteArrayInputStream(decoded));
        assertNotNull(jpeg);
        assertEquals(120, jpeg.getWidth());
        assertEquals(80, jpeg.getHeight());
    }

    @Test
    void rejectsCorruptedImage() {
        MockMultipartFile bad = new MockMultipartFile("photo", "bad.jpg",
                "image/jpeg", new byte[] {1, 2, 3, 4, 5});
        assertThrows(ResponseStatusException.class, () -> AxOmniImageEncoder.encode(bad));
    }

    @Test
    void rejectsOtherContentTypes() {
        MockMultipartFile bad = new MockMultipartFile("photo", "photo.webp",
                "image/webp", new byte[] {1, 2, 3, 4});
        assertThrows(ResponseStatusException.class, () -> AxOmniImageEncoder.encode(bad));
    }
}
