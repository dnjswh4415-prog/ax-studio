package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Base64;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageImageQualityTest {
    private static String encode(BufferedImage image,String format)throws Exception{
        var out=new ByteArrayOutputStream();assertTrue(ImageIO.write(image,format,out));
        return "data:image/"+format+";base64,"+Base64.getEncoder().encodeToString(out.toByteArray());
    }
    private static BufferedImage decode(String data)throws Exception{
        return ImageIO.read(new ByteArrayInputStream(Base64.getDecoder().decode(data.substring(data.indexOf(',')+1))));
    }
    @Test void suitableProviderJpegIsNotReencoded()throws Exception{
        var image=new BufferedImage(1000,1400,BufferedImage.TYPE_INT_RGB);
        String jpeg=encode(image,"jpeg");
        assertEquals(jpeg,AxDetailPageImageService.compress(jpeg));
    }
    @Test void preservesAspectAndNeverUpscales()throws Exception{
        var image=new BufferedImage(700,500,BufferedImage.TYPE_INT_RGB);
        var g=image.createGraphics();g.setColor(Color.WHITE);g.fillRect(0,0,700,500);g.dispose();
        var data=AxDetailPageImageService.compress(encode(image,"png"));
        assertTrue(data.length()<=600_000);
        var decoded=decode(data);assertEquals(700,decoded.getWidth());assertEquals(500,decoded.getHeight());
    }
    @Test void highResolutionSimpleImageKeepsItsNativeSizeWithinBudget()throws Exception{
        var image=new BufferedImage(2400,1600,BufferedImage.TYPE_INT_RGB);
        var g=image.createGraphics();g.setColor(Color.WHITE);g.fillRect(0,0,2400,1600);
        g.setColor(Color.BLACK);g.drawString("Original label",40,40);g.dispose();
        var data=AxDetailPageImageService.compress(encode(image,"png"));
        assertTrue(data.length()<=600_000);var decoded=decode(data);
        assertEquals(2400,decoded.getWidth());assertEquals(1600,decoded.getHeight());
    }
}
