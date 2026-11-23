package com.localfunding.instagram;

import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;
import java.nio.file.*;
import java.util.concurrent.TimeUnit;

@Component
public class InstagramVideoValidator {
    private final JsonMapper json;
    public record Video(int width,int height,double duration) {}
    public InstagramVideoValidator(JsonMapper json){this.json=json;}
    public Video validate(Path file) {
        Path output=null;
        try {
            output=Files.createTempFile("instagram-video-probe-",".json");
            var process=new ProcessBuilder("ffprobe","-v","error","-show_streams","-show_format","-of","json",file.toAbsolutePath().toString())
                    .redirectOutput(output.toFile()).redirectError(ProcessBuilder.Redirect.DISCARD).start();
            if(!process.waitFor(20,TimeUnit.SECONDS)){process.destroyForcibly();throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"동영상 분석 시간이 초과됐습니다.");}
            if(process.exitValue()!=0 || Files.size(output)>65536)throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"손상되었거나 지원하지 않는 MP4 파일입니다.");
            var probe=json.readTree(Files.readAllBytes(output));
            double duration=probe.path("format").path("duration").asDouble();int width=0,height=0,videos=0;
            for(var stream:probe.path("streams")) {
                String type=stream.path("codec_type").asText(),codec=stream.path("codec_name").asText();
                if("video".equals(type)) {
                    videos++;width=stream.path("width").asInt();height=stream.path("height").asInt();
                    if(!"h264".equals(codec))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"릴스는 H.264 영상 코덱의 MP4 파일로 준비해 주세요.");
                }
                if("audio".equals(type)&&!"aac".equals(codec))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"릴스 오디오는 AAC 코덱을 사용해 주세요.");
            }
            if(videos!=1||!Double.isFinite(duration)||duration<3||duration>900||width<320||width>1920||height<320||height>3840||width%2!=0||height%2!=0)
                throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"릴스는 3초~15분, 너비 320~1920px의 MP4 영상으로 준비해 주세요.");
            return new Video(width,height,duration);
        }catch(org.springframework.web.server.ResponseStatusException ex){throw ex;}
        catch(java.io.IOException ex){throw InstagramPublications.fail(HttpStatus.SERVICE_UNAVAILABLE,"동영상 검증 도구(ffprobe)를 실행하지 못했습니다. 서버 설정을 확인해 주세요.");}
        catch(InterruptedException ex){Thread.currentThread().interrupt();throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"동영상 검증이 중단됐습니다.");}
        finally{if(output!=null)try{Files.deleteIfExists(output);}catch(Exception ignored){}}
    }
}
