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
    @Test void extractsLastFrameAndMergesTwoMutedClips() throws Exception {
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
    }
    private static void sample(Path output,String color,int width,int height) throws Exception {
        Process p=new ProcessBuilder("ffmpeg","-hide_banner","-loglevel","error","-y","-f","lavfi","-i",
                "color=c="+color+":s="+width+"x"+height+":r=24","-t","15","-c:v","libx264","-threads","1","-pix_fmt","yuv420p",output.toString())
                .redirectErrorStream(true).redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {
            assertTrue(p.waitFor(45,TimeUnit.SECONDS));
            assertEquals(0,p.exitValue());
        } finally { if(p.isAlive())p.destroyForcibly(); }
    }
}
