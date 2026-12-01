package com.localfunding.instagram;


import com.localfunding.ax.service.AxDraftService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.json.JsonMapper;
import javax.imageio.ImageIO;
import java.net.URI;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Explicit opt-in: one call per selected format (maximum four), no project DB writes or publication. */
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_IMAGE_LIVE_TEST",matches="true")
class InstagramImageLiveSmokeTest {
    @Test void configuredImageProviderAcceptsAnInlineReferenceAndSavesPortrait() throws Exception {
        String key=System.getenv("SCHOOL_AI_API_KEY"),model=System.getenv("SCHOOL_AI_IMAGE_MODEL"),url=System.getenv("SCHOOL_AI_IMAGE_URL");
        assertNotNull(key,"Set the server image API key before opting in");assertFalse(key.isBlank());
        if(model==null||model.isBlank())model="gpt-image-2.5-sunburst";
        if(url==null||url.isBlank())url="https://api.baze.co/v1/gateway/images/generate/";
        Path source=Path.of(System.getenv("AX_INSTAGRAM_IMAGE_SOURCE")),output=Path.of(System.getenv("AX_INSTAGRAM_IMAGE_OUTPUT"));
        Files.createDirectories(output);
        var json=JsonMapper.builder().build();
        var environment=new MockEnvironment().withProperty("school-ai.api-key",key).withProperty("school-ai.image-model",model).withProperty("instagram.storage-dir",output.toString());
        var assets=spy(new InstagramAssets(mock(JdbcTemplate.class),mock(InstagramAccess.class),environment,mock(AxDraftService.class)));
        doReturn(source).when(assets).sourcePath(1,1L,"test-reference");
        var provider=new InstagramImageGateway(json,key,model,URI.create(url));
        var production=new InstagramImageProduction(provider,assets,environment);production.requireConfigured();
        String formats=System.getenv("AX_INSTAGRAM_IMAGE_SIZES");
        var sizes=formats==null?List.of(InstagramImageSize.PORTRAIT):Arrays.stream(formats.split(",")).map(InstagramImageSize::of).distinct().limit(4).toList();
        for(var size:sizes){
        long started=System.nanoTime();
        var rawSize=new java.util.concurrent.atomic.AtomicReference<List<Integer>>();
        doAnswer(call->{var raw=ImageIO.read(new java.io.ByteArrayInputStream(call.getArgument(2)));rawSize.set(List.of(raw.getWidth(),raw.getHeight()));raw.flush();return call.callRealMethod();}).when(assets).saveGenerated(anyLong(),anyLong(),any(byte[].class),eq(size));
        String id=production.generate(1,1L,production.references(1,1L,List.of("test-reference")),
            "Non-private synthetic QA reference only. No real product or brand claims.","Use the supplied colored frame as a visual reference. Ivory background and restrained warm natural light.",
            "Image API connection test","Recompose the supplied geometric reference as a clean editorial still life. Keep its red, green, blue and orange colors recognizable. No text.","",null,0,size);
        Path file=output.resolve(id+".jpg");assertTrue(Files.isRegularFile(file));var image=ImageIO.read(file.toFile());assertNotNull(image);
        assertEquals(size.width,image.getWidth());assertEquals(size.height,image.getHeight());
        var report=new LinkedHashMap<String,Object>();report.put("status","SUCCESS");report.put("model",model);report.put("referencePassed",true);report.put("width",image.getWidth());report.put("height",image.getHeight());report.put("providerDimensions",rawSize.get());report.put("providerSize",size.providerSize);report.put("image",file.toString());report.put("elapsedSeconds",(System.nanoTime()-started)/1_000_000_000.0);report.put("realProductFidelity","NOT_TESTED_SYNTHETIC_REFERENCE");report.put("instagramPublished",false);
        Files.copy(file,output.resolve(size.key+".jpg"),StandardCopyOption.REPLACE_EXISTING);
        Files.writeString(output.resolve("live-result-"+size.key+".json"),json.writeValueAsString(report));
        System.out.println("LIVE_IMAGE_OK model="+model+" format="+size.key+" dimensions="+size.width+"x"+size.height+" elapsedSeconds="+report.get("elapsedSeconds"));
        }
    }
}
