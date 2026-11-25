package com.localfunding.ax.service;

import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.TimeUnit;

/** Private, bounded FFmpeg operations. No shell, user arguments or network inputs. */
@Service
public class AxVideoFfmpegService {
    private final String ffmpeg;
    private final String ffprobe;
    public AxVideoFfmpegService(Environment env) {
        ffmpeg = env.getProperty("school-ai.ffmpeg-path", "ffmpeg");
        ffprobe = env.getProperty("school-ai.ffprobe-path", "ffprobe");
    }
    public void checkAvailable() throws IOException, InterruptedException {
        run(ffmpeg, 10, "-version");
        run(ffprobe, 10, "-version");
    }
    private static String run(String binary, long seconds, String... args) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>();
        command.add(binary);
        command.addAll(List.of(args));
        Path log = Files.createTempFile("ax-ffmpeg-", ".log");
        Process process = null;
        try {
            process = new ProcessBuilder(command).redirectErrorStream(true).redirectOutput(log.toFile()).start();
            process.getOutputStream().close();
            if (!process.waitFor(seconds, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                throw new IOException("FFmpeg 작업 시간이 초과됐어요.");
            }
            if (process.exitValue() != 0) throw new IOException("FFmpeg 처리 실패 (exit " + process.exitValue() + ")");
            return Files.size(log) <= 65536 ? Files.readString(log, StandardCharsets.UTF_8).trim() : "";
        } finally {
            if (process != null && process.isAlive()) process.destroyForcibly();
            Files.deleteIfExists(log);
        }
    }
    double duration(Path file) throws IOException, InterruptedException {
        String value = run(ffprobe, 30, "-v", "error", "-show_entries", "format=duration", "-of",
                "default=noprint_wrappers=1:nokey=1", file.toString());
        try {
            double seconds = Double.parseDouble(value);
            if (!Double.isFinite(seconds) || seconds <= 0) throw new NumberFormatException();
            return seconds;
        } catch (NumberFormatException ex) { throw new IOException("영상 길이를 확인하지 못했어요.", ex); }
    }
    String lastFrame(Path file) throws IOException, InterruptedException {
        Path jpg = Files.createTempFile("ax-last-frame-", ".jpg");
        try {
            run(ffmpeg, 60, "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
                "-sseof", "-0.2", "-i", file.toString(), "-map", "0:v:0",
                "-frames:v", "1", "-vf", "scale=1600:1600:force_original_aspect_ratio=decrease",
                "-q:v", "2", "-update", "1", jpg.toString());
            long size = Files.size(jpg);
            if (size < 16 || size > 4_000_000) throw new IOException("마지막 프레임을 추출하지 못했어요.");
            return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(Files.readAllBytes(jpg));
        } finally { Files.deleteIfExists(jpg); }
    }
    byte[] loopingGif(Path input) throws IOException, InterruptedException {
        Path output=Files.createTempFile("ax-detail-gif-",".gif");
        try{
            run(ffmpeg,90,"-hide_banner","-loglevel","error","-nostdin","-y","-i",input.toString(),
                "-filter_complex_threads","1","-filter_complex",
                "[0:v]trim=duration=5,setpts=PTS-STARTPTS,fps=12,scale=670:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=256[p];[b][p]paletteuse=dither=sierra2_4a[out]",
                "-map","[out]","-an","-t","5","-loop","0",output.toString());
            long bytes=Files.size(output);
            if(bytes<32||bytes>20_000_000)throw new IOException("GIF 파일 크기가 허용 범위를 벗어났어요.");
            return Files.readAllBytes(output);
        }finally{Files.deleteIfExists(output);}
    }
    boolean hasAudio(Path file) throws IOException, InterruptedException {
        return !run(ffprobe,30,"-v","error","-select_streams","a:0","-show_entries",
                "stream=index","-of","csv=p=0",file.toString()).isBlank();
    }
    /** 3–15s clips, matched video and original audio; silence only for clips without audio. */
    void merge(List<Path> inputs, String aspect, Path output) throws IOException, InterruptedException {
        merge(inputs,Collections.nCopies(inputs.size(),15),aspect,output);
    }
    void merge(List<Path> inputs,List<Integer> durations,String aspect,Path output) throws IOException,InterruptedException {
        assemble(inputs,List.of(),durations,aspect,output);
    }
    void mergeWithOriginalPhotos(List<Path> inputs,List<Path> photos,List<Integer> durations,String aspect,Path output) throws IOException,InterruptedException {
        if(photos.size()!=inputs.size()||photos.stream().anyMatch(p->!Files.isRegularFile(p))) throw new IOException("원본 상품 사진을 찾을 수 없어요.");
        assemble(inputs,photos,durations,aspect,output);
    }
    private void assemble(List<Path> inputs,List<Path> photos,List<Integer> durations,String aspect,Path output) throws IOException,InterruptedException {
        if (inputs.isEmpty() || inputs.size()>12 || durations.size()!=inputs.size() || durations.stream().anyMatch(s->s<3||s>15)) throw new IOException("영상 장면 수 또는 길이가 올바르지 않아요.");
        String size = "9:16".equals(aspect) ? "1080:1920" : "1920:1080";
        Path work = Files.createTempDirectory(output.getParent(), "merge-");
        try {
            List<String> list = new ArrayList<>();
            for (int i=0; i<inputs.size(); i++) {
                Path input = inputs.get(i);
                double actual = duration(input);
                int target=durations.get(i);
                if (actual < target-0.9 || actual > target+1.5)
                    throw new IOException("클립 " + (i+1) + "의 실제 길이가 요청한 "+target+"초와 달라 병합할 수 없어요.");
                String name = String.format(Locale.ROOT, "clip-%02d.mkv", i+1);
                String filter = "scale=" + size + ":force_original_aspect_ratio=decrease,pad=" + size
                        + ":(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=1";
                boolean originalAudio=hasAudio(input);
                List<String> args=new ArrayList<>(List.of("-hide_banner","-loglevel","error","-nostdin","-y","-i",input.toString()));
                if (!originalAudio) args.addAll(List.of("-f","lavfi","-i","anullsrc=r=48000:cl=stereo"));
                String videoMap="0:v:0";
                if (!photos.isEmpty()) {
                    int photoInput=originalAudio?1:2;
                    args.addAll(List.of("-i",photos.get(i).toString()));
                    videoMap=photoInput+":v:0";
                    // Keep the full original image visible: animate scale on a padded canvas.
                    // No generative frames, morphing, product replacement or label re-rendering.
                    String w="9:16".equals(aspect)?"1080":"1920";
                    String h="9:16".equals(aspect)?"1920":"1080";
                    int frames=target*30;
                    filter="scale="+w+":"+h+":force_original_aspect_ratio=decrease:force_divisible_by=2,"+
                        "pad="+w+":"+h+":(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,"+
                        "zoompan=z='1+0.035*on/"+Math.max(1,frames-1)+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d="+frames+":s="+w+"x"+h+":fps=30,setsar=1";
                    // 4% safety border ensures the product/photo edges stay visible while zooming.
                    filter="scale="+(Integer.parseInt(w)*96/100/2*2)+":"+(Integer.parseInt(h)*96/100/2*2)+":force_original_aspect_ratio=decrease:force_divisible_by=2,"+filter.substring(filter.indexOf("pad="));
                }
                // PCM intermediate avoids AAC encoder priming/padding accumulating at every cut.
                args.addAll(List.of("-map",videoMap,"-map",originalAudio?"0:a:0":"1:a:0",
                        "-filter_threads","2","-vf",filter,
                        "-af","aresample=48000:async=1:first_pts=0,apad,atrim=duration="+target,
                        "-t",String.valueOf(target),"-c:v","libx264","-preset","fast","-crf","18",
                        "-threads","2","-pix_fmt","yuv420p","-c:a","pcm_s16le","-ar","48000","-ac","2",
                        work.resolve(name).toString()));
                run(ffmpeg,300,args.toArray(String[]::new));
                if (Math.abs(duration(work.resolve(name))-target) > .15) throw new IOException("클립 길이 정규화 실패");
                list.add("file '" + name + "'");
                list.add("duration "+target);
            }
            Path manifest = work.resolve("clips.txt");
            Files.write(manifest, list, StandardCharsets.UTF_8);
            Path merged = work.resolve("final.mp4");
            int total=durations.stream().mapToInt(Integer::intValue).sum();
            run(ffmpeg, 120, "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
                    "-f","concat","-safe","1","-i",manifest.toString(),"-map","0:v:0","-map","0:a:0",
                    "-c:v","copy","-c:a","aac","-b:a","192k","-ar","48000","-ac","2",
                    "-t",String.valueOf(total),"-movflags","+faststart",merged.toString());
            if (Math.abs(duration(merged)-total) > .25 || !hasAudio(merged))
                throw new IOException("최종 영상 길이 또는 오디오 검증 실패");
            Files.move(merged, output, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            try (var files = Files.walk(work)) {
                for (Path path : files.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(path);
            }
        }
    }
}
