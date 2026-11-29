package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AxDetailProductMaskTest {
    static String jpeg(BufferedImage image)throws Exception{
        var out=new ByteArrayOutputStream();ImageIO.write(image,"jpeg",out);
        return "data:image/jpeg;base64,"+Base64.getEncoder().encodeToString(out.toByteArray());
    }
    static BufferedImage fixture(boolean plain){
        var image=new BufferedImage(600,800,BufferedImage.TYPE_INT_RGB);
        var g=image.createGraphics();
        g.setColor(Color.WHITE);g.fillRect(0,0,600,800);
        if(!plain){g.setColor(Color.BLUE);g.fillRect(0,0,60,800);}
        g.setColor(new Color(152,45,25));g.fillRect(160,140,280,520);
        // Enclosed white label must stay opaque.
        g.setColor(Color.WHITE);g.fillRect(205,310,190,120);
        g.dispose();return image;
    }
    @Test void preservesInteriorLabelAndAspect()throws Exception{
        var cut=AxDetailProductMask.separate(jpeg(fixture(true))).orElseThrow();
        var img=cut.image();
        assertTrue(img.getHeight()>img.getWidth());
        int label=img.getRGB(img.getWidth()/2,img.getHeight()/2);
        assertEquals(255,label>>>24);assertTrue((label&255)>200);
        var composite=AxDetailProductMask.compose(cut,null,Color.WHITE);
        assertEquals(1600,composite.getWidth());assertEquals(1200,composite.getHeight());
        assertTrue(AxDetailProductMask.render(cut,null,Color.WHITE).length()<=600_000);
    }
    @Test void rejectsBusyEdgeAndAllBackground()throws Exception{
        assertTrue(AxDetailProductMask.separate(jpeg(fixture(false))).isEmpty());
        var empty=new BufferedImage(600,800,BufferedImage.TYPE_INT_RGB);
        assertTrue(AxDetailProductMask.separate(jpeg(empty)).isEmpty());
    }
    @Test void uncertainMaskRetainsOriginal()throws Exception{
        var mapper=JsonMapper.builder().build();
        var draft=mapper.createObjectNode();draft.putObject("result").putObject("design").put("paper","#FFFFFF");
        var photo=mapper.createObjectNode().put("data",jpeg(fixture(false)));
        var asset=AxDetailPageService.preserveScale(draft,photo,0);
        assertEquals("original-fallback",asset.get("preservation"));
        assertEquals(photo.path("data").asText(),asset.get("data"));
    }
    @Test void safeMaskUsesLocalStudio()throws Exception{
        var mapper=JsonMapper.builder().build();
        var draft=mapper.createObjectNode();draft.putObject("result").putObject("design").put("paper","#FFFFFF");
        var asset=AxDetailPageService.preserveScale(draft,mapper.createObjectNode().put("data",jpeg(fixture(true))),0);
        assertEquals("masked-studio",asset.get("preservation"));
        assertTrue(((String)asset.get("data")).length()<=600_000);
    }
}
