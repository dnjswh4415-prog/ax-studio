package com.localfunding.instagram;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class InstagramImageSizeTest {
    @TempDir Path temp;
    final JsonMapper json=JsonMapper.builder().build();
    @Test void validatesSizesAndKeepsLegacyJobsPortrait(){
        assertEquals(InstagramImageSize.PORTRAIT,InstagramImageSize.of(null));
        assertThrows(Exception.class,()->InstagramImageSize.of(""));assertThrows(Exception.class,()->InstagramImageSize.of("1080x9000"));
        for(var size:InstagramImageSize.values()){
            assertEquals(size,InstagramImageSize.of(size.key));
            var facts=json.readTree(size.context("{\"savedProject\":{\"title\":\"DB 정보\"}}",json));
            assertEquals(size.width,facts.path("imageSpecification").path("width").asInt());assertEquals(size.height,facts.path("imageSpecification").path("height").asInt());
            assertEquals("DB 정보",facts.path("savedProject").path("title").asText());
        }
    }
    @Test void transparentReplacementUsesWhiteInsteadOfBlackBackground() throws Exception {
        var input=new BufferedImage(100,100,BufferedImage.TYPE_INT_ARGB);var drawing=input.createGraphics();drawing.setColor(java.awt.Color.RED);drawing.fillOval(30,30,40,40);drawing.dispose();var bytes=new ByteArrayOutputStream();ImageIO.write(input,"png",bytes);
        var assets=new InstagramAssets(mock(JdbcTemplate.class),mock(InstagramAccess.class),new MockEnvironment().withProperty("instagram.storage-dir",temp.toString()),mock(com.localfunding.ax.service.AxDraftService.class));
        String id=String.valueOf(assets.saveGenerated(1,2L,bytes.toByteArray(),InstagramImageSize.SQUARE).get("id"));var output=ImageIO.read(temp.resolve(id+".jpg").toFile());int corner=output.getRGB(0,0);assertTrue((corner>>16&255)>245&&(corner>>8&255)>245&&(corner&255)>245);assertEquals(1080,output.getWidth());assertEquals(1080,output.getHeight());
    }
    @Test void passesEveryFormatThroughHttpAndStoresExactPixelsWithoutStretching() throws Exception {
        var fixture=new BufferedImage(1024,768,BufferedImage.TYPE_INT_RGB);var drawing=fixture.createGraphics();drawing.setColor(java.awt.Color.WHITE);drawing.fillRect(0,0,1024,768);drawing.setColor(java.awt.Color.RED);drawing.fillOval(432,304,160,160);drawing.dispose();var out=new ByteArrayOutputStream();ImageIO.write(fixture,"jpeg",out);
        String inline="data:image/jpeg;base64,"+Base64.getEncoder().encodeToString(out.toByteArray());var requests=new ArrayList<JsonNode>();
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/images",exchange->{requests.add(json.readTree(exchange.getRequestBody().readAllBytes()));byte[] body=json.writeValueAsBytes(Map.of("data",List.of(Map.of("url",inline))));exchange.sendResponseHeaders(200,body.length);exchange.getResponseBody().write(body);exchange.close();});server.start();
        try{
            var env=new MockEnvironment().withProperty("instagram.storage-dir",temp.toString()).withProperty("school-ai.api-key","fixture");
            var assets=spy(new InstagramAssets(mock(JdbcTemplate.class),mock(InstagramAccess.class),env,mock(com.localfunding.ax.service.AxDraftService.class)));
            doNothing().when(assets).requirePublishable(anyLong(),anyLong(),anyString());
            var gateway=new InstagramImageGateway(json,"fixture","gpt-image-2.5-sunburst",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/images"));
            var production=new InstagramImageProduction(gateway,assets,env);
            for(var size:InstagramImageSize.values()){
                String id=production.generate(1,2L,List.of(inline),"확인된 정보","중앙 제품과 자연광","소개","원본 제품 보존","",null,0,size);
                var image=ImageIO.read(temp.resolve(id+".jpg").toFile());assertEquals(size.width,image.getWidth());assertEquals(size.height,image.getHeight());
                int left=image.getWidth(),right=0,top=image.getHeight(),bottom=0;
                for(int y=0;y<image.getHeight();y++)for(int x=0;x<image.getWidth();x++){int rgb=image.getRGB(x,y);if((rgb>>16&255)>150&&(rgb>>8&255)<100&&(rgb&255)<100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
                assertTrue(right>left&&bottom>top);assertTrue(Math.abs((right-left)-(bottom-top))<=3,"a reference circle must stay circular after postprocessing");image.flush();
                assets.requireGeneratedSize(1,2L,id,size);
                assertThrows(Exception.class,()->assets.requireGeneratedSize(1,2L,id,size==InstagramImageSize.SQUARE?InstagramImageSize.STORY:InstagramImageSize.SQUARE));
                var request=requests.getLast();assertEquals(size.providerSize,request.path("size").asText());assertFalse(request.has("image_size"));
                assertEquals("gpt-image-2.5-sunburst",request.path("model").asText());assertEquals(inline,request.path("input_images").path(0).asText());
                assertTrue(request.path("prompt").asText().contains(size.width+"x"+size.height));assertTrue(request.path("prompt").asText().contains(size.aspectRatio));
            }
            assertEquals(4,requests.size());
        }finally{server.stop(0);}
    }
}
