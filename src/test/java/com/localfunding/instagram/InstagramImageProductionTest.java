package com.localfunding.instagram;


import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.nio.file.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class InstagramImageProductionTest {
    @TempDir Path temp;
    @Test void instagramGatewayUsesDetailPageWireFormatWithProductPixelsAndDynamicDirection() throws Exception {
        var json=JsonMapper.builder().build();var captured=new AtomicReference<JsonNode>();
        var file=temp.resolve("product.png");var photo=new BufferedImage(600,800,BufferedImage.TYPE_INT_RGB);photo.setRGB(300,400,0xff0000);ImageIO.write(photo,"png",file.toFile());
        String responseImage="data:image/png;base64,"+Base64.getEncoder().encodeToString(Files.readAllBytes(file));
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/images",exchange->{
            captured.set(json.readTree(exchange.getRequestBody().readAllBytes()));
            byte[] response=json.writeValueAsString(Map.of("data",List.of(Map.of("url",responseImage)))).getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,response.length);exchange.getResponseBody().write(response);exchange.close();
        });server.start();
        try {
            var assets=mock(InstagramAssets.class);when(assets.sourcePath(1,2L,"source")).thenReturn(file);when(assets.generatedPath(1,2L,"previous")).thenReturn(file);when(assets.saveGenerated(eq(1L),eq(2L),any(),eq(InstagramImageSize.PORTRAIT))).thenReturn(Map.of("id","generated"));
            var provider=new InstagramImageGateway(json,"mock-provider-key","gpt-image-2.5-sunburst",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/images"));
            var images=new InstagramImageProduction(provider,assets,new MockEnvironment().withProperty("school-ai.api-key","mock-provider-key").withProperty("school-ai.image-model","gpt-image-2.5-sunburst"));
            images.requireConfigured();assertEquals("gpt-image-2.5-sunburst",images.model());
            String id=images.generate(1,2L,images.references(1,2L,List.of("source")),"확정된 제품 정보","브랜드 고유 아이보리 색감","제품 소개","실제 제품과 부드러운 자연광","배경을 밝게","previous",0);
            assertEquals("generated",id);var request=captured.get();assertEquals("gpt-image-2.5-sunburst",request.path("model").asText());assertEquals("1024x1536",request.path("size").asText());assertFalse(request.has("image_size"));assertEquals(2,request.path("input_images").size());
            assertTrue(request.path("prompt").asText().contains("브랜드 고유 아이보리 색감"));assertTrue(request.path("prompt").asText().contains("배경을 밝게"));
            byte[] input=Base64.getDecoder().decode(request.path("input_images").path(0).asText().split(",",2)[1]);assertNotNull(ImageIO.read(new ByteArrayInputStream(input)));
            verify(assets).saveGenerated(eq(1L),eq(2L),argThat(bytes->{try{return ImageIO.read(new ByteArrayInputStream(bytes))!=null;}catch(IOException ex){return false;}}),eq(InstagramImageSize.PORTRAIT));
        }finally{server.stop(0);}
    }
    @Test void noKeyAndNoReferenceNeverPretendAnImageWasCreated() throws Exception {
        var provider=mock(InstagramImageGateway.class);var images=new InstagramImageProduction(provider,mock(InstagramAssets.class),new MockEnvironment());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,images::requireConfigured);
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->images.references(1,2L,List.of()));
        verifyNoInteractions(provider);
    }
    @Test void gatewayRejectsAuthFailureMissingImagesAndRemoteUrls() throws Exception {
        var json=JsonMapper.builder().build();var status=new java.util.concurrent.atomic.AtomicInteger(401);var response=new AtomicReference<>("{}");
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);server.createContext("/images",exchange->{byte[] data=response.get().getBytes(java.nio.charset.StandardCharsets.UTF_8);exchange.sendResponseHeaders(status.get(),data.length);exchange.getResponseBody().write(data);exchange.close();});server.start();
        try{
            var gateway=new InstagramImageGateway(json,"fixture-key","gpt-image-2.5-sunburst",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/images"));
            assertTrue(assertThrows(Exception.class,()->gateway.render("Instagram campaign",List.of("data:image/jpeg;base64,ZmFrZQ=="),"3:4")).getMessage().contains("401"));
            status.set(200);response.set("{\"data\":[]}");assertThrows(Exception.class,()->gateway.render("Instagram campaign",List.of("data:image/jpeg;base64,ZmFrZQ=="),"3:4"));
            response.set("{\"data\":[{\"url\":\"http://169.254.169.254/private\"}]}");assertThrows(Exception.class,()->gateway.render("Instagram campaign",List.of("data:image/jpeg;base64,ZmFrZQ=="),"3:4"));
        }finally{server.stop(0);}
    }
}
