package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;
import java.nio.file.*;
import java.util.List;
import java.util.concurrent.TimeUnit;
import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

class AxVideoFfmpegServiceTest {
    @TempDir Path dir;
    @Test void extractsLastFrameAndMergesTwoSilentClips() throws Exception {
        var service = new AxVideoFfmpegService(new MockEnvironment());
        try { service.checkAvailable(); }
        catch (java.io.IOException ex) { assumeTrue(false,"FFmpeg and FFprobe are required for integration test"); }
        Path first = dir.resolve("first.mp4"), second = dir.resolve("second.mp4");
        sample(first,"red",320,240);
        sample(second,"blue",240,320);
        assertTrue(service.lastFrame(first).startsWith("data:image/jpeg;base64,"));
        Path output=dir.resolve("output.mp4");
        service.merge(List.of(first,second),"16:9",output);
        assertTrue(Files.size(output)>0);
        assertEquals(30.0,service.duration(output),.25);
        assertTrue(service.hasAudio(output));
    }
    @Test void mergesVariableLengthClips() throws Exception {
        var service=new AxVideoFfmpegService(new MockEnvironment());
        try {service.checkAvailable();} catch(java.io.IOException ex){assumeTrue(false,"FFmpeg required");}
        Path first=dir.resolve("a.mp4"),second=dir.resolve("b.mp4");
        sample(first,"red",320,240,3);sample(second,"blue",320,240,5);
        Path out=dir.resolve("variable.mp4");
        service.merge(List.of(first,second),List.of(3,5),"16:9",out);
        assertEquals(8.0,service.duration(out),.25);
    }
    @Test void preservesAudibleSourceAndFillsOnlyMissingAudio() throws Exception {
        var service=new AxVideoFfmpegService(new MockEnvironment());
        try {service.checkAvailable();} catch(java.io.IOException ex){assumeTrue(false,"FFmpeg required");}
        Path first=dir.resolve("tone.mp4"),second=dir.resolve("silent.mp4"),third=dir.resolve("tone2.mp4");
        tone(first,440);sample(second,"blue",320,240,3);tone(third,660);
        assertTrue(service.hasAudio(first));assertFalse(service.hasAudio(second));
        Path out=dir.resolve("audio.mp4");
        service.merge(List.of(first,second,third),List.of(3,3,3),"16:9",out);
        assertEquals(9.0,service.duration(out),.25);
        assertTrue(service.hasAudio(out));
        assertTrue(peak(out,1)>-35,"First source audio should remain audible");
        assertTrue(peak(out,4)<-65,"Missing source audio should remain silent");
        assertTrue(peak(out,7)>-35,"Later source audio should remain audible and in sync");
    }
    @Test void originalPhotoModePreservesReferencePixelsAndSourceAudio() throws Exception {
        var service=new AxVideoFfmpegService(new MockEnvironment());
        try {service.checkAvailable();} catch(java.io.IOException ex){assumeTrue(false,"FFmpeg required");}
        Path clip=dir.resolve("generated-red.mp4"),photo=dir.resolve("original-blue.jpg");
        tone(clip,440);
        var image=new java.awt.image.BufferedImage(320,240,java.awt.image.BufferedImage.TYPE_INT_RGB);
        var g=image.createGraphics();
        try {g.setColor(java.awt.Color.BLUE);g.fillRect(0,0,320,240);}finally{g.dispose();}
        assertTrue(javax.imageio.ImageIO.write(image,"jpg",photo.toFile()));
        Path out=dir.resolve("preserved.mp4");
        service.mergeWithOriginalPhotos(List.of(clip),List.of(photo),List.of(3),"16:9",out);
        assertEquals(3.0,service.duration(out),.25);
        assertTrue(peak(out,1)>-35);
        Path frame=dir.resolve("last.png");
        Process p=new ProcessBuilder("ffmpeg","-v","error","-y","-ss","2.8","-i",out.toString(),
                "-frames:v","1",frame.toString()).redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {assertTrue(p.waitFor(45,TimeUnit.SECONDS));assertEquals(0,p.exitValue());}
        finally{if(p.isAlive())p.destroyForcibly();}
        var decoded=javax.imageio.ImageIO.read(frame.toFile());
        var color=new java.awt.Color(decoded.getRGB(decoded.getWidth()/2,decoded.getHeight()/2));
        assertTrue(color.getBlue()>200 && color.getRed()<30,"Last frame must retain the original blue photo, not the generated red clip");
    }
    @Test void createsFiveSecondLoopingGif() throws Exception {
        var service=new AxVideoFfmpegService(new MockEnvironment());
        try {service.checkAvailable();} catch(java.io.IOException ex){assumeTrue(false,"FFmpeg required");}
        Path clip=dir.resolve("gif-source.mp4");
        sample(clip,"blue",320,240,5);
        byte[] gif=service.loopingGif(clip);
        assertEquals("GIF89a",new String(gif,0,6,java.nio.charset.StandardCharsets.US_ASCII));
        assertTrue(new String(gif,java.nio.charset.StandardCharsets.ISO_8859_1).contains("NETSCAPE2.0"));
        Path output=dir.resolve("output.gif");Files.write(output,gif);
        assertEquals(5.0,service.duration(output),.15);
        assertFalse(service.hasAudio(output));
    }
    private static void tone(Path out,int frequency) throws Exception {
        Process p=new ProcessBuilder("ffmpeg","-hide_banner","-loglevel","error","-y",
                "-f","lavfi","-i","color=c=red:s=320x240:r=24",
                "-f","lavfi","-i","sine=frequency="+frequency+":sample_rate=44100",
                "-t","3","-c:v","libx264","-threads","1","-pix_fmt","yuv420p","-c:a","aac",out.toString())
                .redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {assertTrue(p.waitFor(45,TimeUnit.SECONDS));assertEquals(0,p.exitValue());}
        finally{if(p.isAlive())p.destroyForcibly();}
    }
    private static double peak(Path out,int offset) throws Exception {
        Path log=Files.createTempFile("ax-audio-test-", ".log");
        Process p=null;
        try {
            p=new ProcessBuilder("ffmpeg","-hide_banner","-ss",String.valueOf(offset),"-i",out.toString(),
                    "-t","1","-vn","-af","volumedetect","-f","null","-").redirectErrorStream(true).redirectOutput(log.toFile()).start();
            assertTrue(p.waitFor(45,TimeUnit.SECONDS));assertEquals(0,p.exitValue());
            var m=java.util.regex.Pattern.compile("max_volume: (-?[0-9.]+) dB").matcher(Files.readString(log));
            assertTrue(m.find(),"Volume information must be present");
            return Double.parseDouble(m.group(1));
        }finally{if(p!=null&&p.isAlive())p.destroyForcibly();Files.deleteIfExists(log);}
    }
    private static void sample(Path output,String color,int width,int height) throws Exception {sample(output,color,width,height,15);}
    private static void sample(Path output,String color,int width,int height,int seconds) throws Exception {
        Process p=new ProcessBuilder("ffmpeg","-hide_banner","-loglevel","error","-y","-f","lavfi","-i",
                "color=c="+color+":s="+width+"x"+height+":r=24","-t",String.valueOf(seconds),"-c:v","libx264","-threads","1","-pix_fmt","yuv420p",output.toString())
                .redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {
            assertTrue(p.waitFor(45,TimeUnit.SECONDS));
            assertEquals(0,p.exitValue());
        } finally { if(p.isAlive())p.destroyForcibly(); }
    }
}
