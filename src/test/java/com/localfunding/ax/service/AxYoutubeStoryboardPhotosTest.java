package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AxYoutubeStoryboardPhotosTest {
    private static MockMultipartFile photo(int rgb, int bytes) throws Exception {
        BufferedImage image = new BufferedImage(12, 8, BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < 12; x++) {
            for (int y = 0; y < 8; y++) image.setRGB(x, y, rgb);
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, "png", out));
        byte[] raw = out.toByteArray();
        return new MockMultipartFile("referencePhoto", "photo.png", "image/png",
                bytes == 0 ? raw : Arrays.copyOf(raw, bytes));
    }

    @Test
    void acceptsNoPhotoAndThreePhotosIncludingExactSizeLimit() throws Exception {
        assertTrue(AxYoutubeMetadataService.encodeStoryboardImages(null).isEmpty());
        assertTrue(AxYoutubeMetadataService.encodeStoryboardImages(List.of()).isEmpty());
        List<MultipartFile> photos = List.of(photo(0xff0000, 8_000_000), photo(0x00ff00, 0), photo(0x0000ff, 0));
        List<String> encoded = AxYoutubeMetadataService.encodeStoryboardImages(photos);
        assertEquals(3, encoded.size());
        assertTrue(encoded.stream().allMatch(x -> x.startsWith("data:image/jpeg;base64,")));
        assertEquals(3, encoded.stream().distinct().count());
        assertEquals(AxYoutubeMetadataService.encodeStoryboardImages(List.of(photos.getFirst())).getFirst(), encoded.getFirst());
    }

    @Test
    void rejectsTooManyTooLargeUnsupportedEmptyAndCorruptPhotos() throws Exception {
        MultipartFile valid = photo(0xff0000, 0);
        assertThrows(ResponseStatusException.class, () ->
                AxYoutubeMetadataService.encodeStoryboardImages(List.of(valid, valid, valid, valid)));
        MultipartFile oversized = photo(0xff0000, 8_000_001);
        assertThrows(ResponseStatusException.class, () ->
                AxYoutubeMetadataService.encodeStoryboardImages(List.of(valid, oversized)));
        for (MultipartFile invalid : List.of(
                new MockMultipartFile("referencePhoto", "a.webp", "image/webp", new byte[]{1}),
                new MockMultipartFile("referencePhoto", "empty.png", "image/png", new byte[0]),
                new MockMultipartFile("referencePhoto", "corrupt.png", "image/png", new byte[]{1}))) {
            assertThrows(ResponseStatusException.class, () ->
                    AxYoutubeMetadataService.encodeStoryboardImages(List.of(valid, invalid)));
        }
    }
}
