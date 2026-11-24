package com.localfunding.ax.service;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.file.*;
import java.sql.Statement;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** Durable single-server production queue, reusing the proven 15-second Gateway adapter. */
@Service
public class AxVideoProductionService {
    private static final Logger log = LoggerFactory.getLogger(AxVideoProductionService.class);
    private static final String MODEL = "google/gemini-omni-flash/v1.2";
    private final AxYoutubeAuthService auth;
    private final AxOmniVideoService omni;
    private final AxVideoFfmpegService ffmpeg;
    private final JdbcTemplate jdbc;
    private final Environment env;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicBoolean running = new AtomicBoolean();

    public AxVideoProductionService(AxYoutubeAuthService auth, AxOmniVideoService omni,
                                    AxVideoFfmpegService ffmpeg, JdbcTemplate jdbc, Environment env) {
        this.auth=auth; this.omni=omni; this.ffmpeg=ffmpeg; this.jdbc=jdbc; this.env=env;
    }
    private record Production(long id,long projectId,long userId,int seconds,String aspect,String prefix,String status,String error) {}
    private record Clip(int sequence,String prompt,String status,Long jobId,Integer photoIndex,int seconds) {}
    private Path root() {
        return Path.of(env.getProperty("school-ai.video-storage-dir","./private-ai-videos")).toAbsolutePath().normalize();
    }
    private Path file(Production p,String suffix) {
        return root().resolve(UUID.fromString(p.prefix()).toString()+suffix);
    }
    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,message);
    }
    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT,message);
    }
    private List<Production> query(String where,Object... args) {
        return jdbc.query("SELECT id,ax_project_id,user_id,target_duration,aspect_ratio,storage_prefix,status,error_message FROM ax_video_productions "+where,
                (rs,i)->new Production(rs.getLong(1),rs.getLong(2),rs.getLong(3),rs.getInt(4),rs.getString(5),rs.getString(6),rs.getString(7),rs.getString(8)),args);
    }
    private Production owned(long projectId,Long userId,long id) {
        auth.requireOwner(projectId,userId);
        return query("WHERE id=? AND ax_project_id=? AND user_id=?",id,projectId,userId).stream().findFirst()
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"영상 제작 작업이 없어요."));
    }
    private List<Clip> clips(long id) {
        return jdbc.query("SELECT c.sequence_number,c.prompt,c.status,c.video_job_id,r.photo_index,COALESCE(r.duration_seconds,15) FROM ax_video_production_clips c LEFT JOIN ax_video_clip_references r ON r.production_id=c.production_id AND r.sequence_number=c.sequence_number WHERE c.production_id=? ORDER BY c.sequence_number",
                (rs,i)->new Clip(rs.getInt(1),rs.getString(2),rs.getString(3),rs.getObject(4,Long.class),rs.getObject(5,Integer.class),rs.getInt(6)),id);
    }
    static int clipCount(int duration) {
        if (duration<15 || duration>180 || duration%15!=0) throw bad("15초 단위로 최대 3분까지 선택할 수 있어요.");
        return duration/15;
    }
    static List<Integer> clipDurations(int seconds,int photoCount) {
        if (photoCount<1 || photoCount>5) throw bad("제품 사진은 1~5장 등록해주세요.");
        int count=Math.max(clipCount(seconds),photoCount);
        List<Integer> result=new ArrayList<>();
        for(int i=0;i<count;i++) result.add(seconds/count+(i<seconds%count?1:0));
        return result;
    }
    private static String referenceSuffix(int photoIndex) { return photoIndex==0?"-ref.jpg":"-ref-"+(photoIndex+1)+".jpg"; }
    @Transactional
    public Map<String,Object> start(long projectId,Long userId,List<MultipartFile> photos,int seconds,String aspect,List<String> prompts,String visualMode) {
        if (!List.of("photo_preserve","ai_motion").contains(visualMode)) throw bad("영상 제작 방식을 확인해주세요.");
        auth.requireOwner(projectId,userId);
        if (photos==null) throw bad("제품 사진을 등록해주세요.");
        List<Integer> durations=clipDurations(seconds,photos.size());
        int count=durations.size();
        if (!List.of("16:9","9:16").contains(aspect) || prompts==null || prompts.size()!=count ||
                prompts.stream().anyMatch(p->p==null || p.isBlank() || p.length()>4000)) throw bad("영상 비율 또는 장면별 연출 설명을 확인해주세요.");
        if (!MODEL.equals(env.getProperty("school-ai.video-model","").trim()) || !Boolean.TRUE.equals(omni.config(projectId,userId).get("enabled")))
            throw conflict("Gemini Omni Flash 1.2 학교 API 설정이 필요해요.");
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",projectId,userId);
        if (!query("WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')",projectId,userId).isEmpty())
            throw conflict("이미 제작 중인 영상이 있어요.");
        Integer active=jdbc.queryForObject("SELECT COUNT(*) FROM ax_ai_video_jobs WHERE ax_project_id=? AND user_id=? AND status='processing'",Integer.class,projectId,userId);
        if (active!=null && active>0) throw conflict("기존 영상 생성 작업을 먼저 완료해주세요.");
        List<String> encodedPhotos=photos.stream().map(AxOmniImageEncoder::encode).toList();
        String prefix=UUID.randomUUID().toString();
        List<Path> references=new ArrayList<>();
        try {
            ffmpeg.checkAvailable();
            Files.createDirectories(root());
            for(int i=0;i<encodedPhotos.size();i++) {
                String encoded=encodedPhotos.get(i);
                Path reference=root().resolve(prefix+referenceSuffix(i));
                references.add(reference);
                Files.write(reference,Base64.getDecoder().decode(encoded.substring(encoded.indexOf(',')+1)),StandardOpenOption.CREATE_NEW);
            }
            var holder=new GeneratedKeyHolder();
            jdbc.update(connection->{
                var s=connection.prepareStatement("INSERT INTO ax_video_productions(ax_project_id,user_id,target_duration,aspect_ratio,storage_prefix,status) VALUES (?,?,?,?,?,'queued')",Statement.RETURN_GENERATED_KEYS);
                s.setLong(1,projectId); s.setLong(2,userId); s.setInt(3,seconds); s.setString(4,aspect); s.setString(5,prefix); return s;
            },holder);
            long id=Objects.requireNonNull(holder.getKey()).longValue();
            jdbc.update("INSERT INTO ax_video_visual_modes(production_id,visual_mode) VALUES (?,?)",id,visualMode);
            for (int i=0;i<count;i++) {
                jdbc.update("INSERT INTO ax_video_production_clips(production_id,sequence_number,prompt,status) VALUES (?,?,?,'queued')",id,i+1,prompts.get(i));
                jdbc.update("INSERT INTO ax_video_clip_references(production_id,sequence_number,photo_index,duration_seconds) VALUES (?,?,?,?)",id,i+1,i%photos.size(),durations.get(i));
            }
            return view(owned(projectId,userId,id));
        } catch (Exception ex) {
            for(Path reference:references) try { Files.deleteIfExists(reference); } catch (IOException ignored) {}
            if (ex instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("AX production setup failed, project={}",projectId,ex);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"영상 제작 준비 실패. FFmpeg/FFprobe 설치와 서버 저장 폴더를 확인해주세요.",ex);
        }
    }
    public Map<String,Object> latest(long projectId,Long userId) {
        auth.requireOwner(projectId,userId);
        return query("WHERE ax_project_id=? AND user_id=? ORDER BY id DESC LIMIT 1",projectId,userId).stream().findFirst()
                .<Map<String,Object>>map(p->Map.of("found",true,"jobId",p.id())).orElseGet(()->Map.of("found",false));
    }
    private String visualMode(long id) {
        return jdbc.queryForList("SELECT visual_mode FROM ax_video_visual_modes WHERE production_id=?",String.class,id).stream().findFirst().orElse("ai_motion");
    }
    private Map<String,Object> view(Production p) {
        List<Clip> clips=clips(p.id());
        long done=clips.stream().filter(c->"completed".equals(c.status())).count();
        boolean saved="completed".equals(p.status())&&Files.isRegularFile(file(p,"-final.mp4"));
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("id",p.id()); result.put("durationSeconds",p.seconds()); result.put("resolution","1080p");
        result.put("model",MODEL); result.put("saved",saved); result.put("visualMode",visualMode(p.id()));
        result.put("status","queued".equals(p.status())?"processing":("completed".equals(p.status())&&!saved?"failed":p.status()));
        result.put("phase",saved?"completed":("failed".equals(result.get("status"))?"failed":done==clips.size()?"merging":"generating"));
        result.put("clips",clips.stream().map(c->Map.of("sequence",c.sequence(),"status",c.status(),"durationSeconds",c.seconds(),"photoNumber",c.photoIndex()==null?0:c.photoIndex()+1)).toList());
        result.put("completedClips",done); result.put("totalClips",clips.size());
        if (p.error()!=null) result.put("errorMessage",p.error());
        if ("completed".equals(p.status())&&!saved) result.put("errorMessage","최종 MP4 파일을 찾을 수 없어요. 병합을 다시 시도해주세요.");
        if (saved) try { result.put("fileBytes",Files.size(file(p,"-final.mp4"))); } catch(IOException ignored) {}
        return result;
    }
    public Map<String,Object> status(long projectId,Long userId,long id) { return view(owned(projectId,userId,id)); }
    @Transactional
    public Map<String,Object> retry(long projectId,Long userId,long id) {
        Production p=owned(projectId,userId,id);
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",projectId,userId);
        p=owned(projectId,userId,id);
        if (!"failed".equals(p.status()) && !("completed".equals(p.status())&&!Files.isRegularFile(file(p,"-final.mp4"))))
            throw conflict("실패한 제작 작업만 다시 시도할 수 있어요.");
        if (!query("WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')",projectId,userId).isEmpty())
            throw conflict("다른 영상 제작 작업이 진행 중이에요.");
        for (Clip c:clips(id)) if ("failed".equals(c.status()) || "submitting".equals(c.status())) {
            Long jobId=c.jobId();
            if (jobId!=null) {
                String state=jdbc.queryForObject("SELECT status FROM ax_ai_video_jobs WHERE id=? AND ax_project_id=? AND user_id=?",String.class,jobId,projectId,userId);
                if ("failed".equals(state)) jobId=null;
            }
            jdbc.update("UPDATE ax_video_production_clips SET status='queued',video_job_id=? WHERE production_id=? AND sequence_number=?",jobId,id,c.sequence());
        }
        jdbc.update("UPDATE ax_video_productions SET status='queued',error_message=NULL WHERE id=?",id);
        return view(owned(projectId,userId,id));
    }
    /** Reassemble saved clips only. No new paid Gateway generation. */
    @Transactional
    public Map<String,Object> remerge(long projectId,Long userId,long id) {
        auth.requireOwner(projectId,userId);
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",projectId,userId);
        Production p=owned(projectId,userId,id);
        if (!"completed".equals(p.status())) throw conflict("완료된 영상만 다시 병합할 수 있어요.");
        if (!query("WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')",projectId,userId).isEmpty())
            throw conflict("다른 영상 제작 작업이 진행 중이에요.");
        List<Clip> saved=clips(id);
        if (saved.isEmpty()||saved.stream().anyMatch(c->!"completed".equals(c.status())||c.jobId()==null))
            throw conflict("원본 클립이 모두 저장되어 있어야 해요.");
        for (Clip c:saved) omni.savedPath(projectId,userId,c.jobId());
        jdbc.update("UPDATE ax_video_productions SET status='queued',error_message=NULL WHERE id=?",id);
        return view(owned(projectId,userId,id));
    }
    public ResponseEntity<Resource> download(long projectId,Long userId,long id) throws IOException {
        Production p=owned(projectId,userId,id);
        Path path=file(p,"-final.mp4");
        if (!"completed".equals(p.status()) || !Files.isRegularFile(path)) throw conflict("최종 영상 제작이 끝나지 않았어요.");
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("video/mp4")).contentLength(Files.size(path))
                .header(HttpHeaders.CACHE_CONTROL,"no-store")
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"ax-studio-"+p.seconds()+"s.mp4\"")
                .body(new FileSystemResource(path));
    }
    @Scheduled(initialDelay=10000,fixedDelay=10000)
    public void schedule() {
        if (!running.compareAndSet(false,true)) return;
        try {
            worker.submit(()->{
                try {
                    for (Production p:query("WHERE status IN ('queued','processing') ORDER BY id")) {
                        if (Thread.currentThread().isInterrupted()) break;
                        try { advance(p); }
                        catch (Exception ex) {
                            if (ex instanceof InterruptedException) { Thread.currentThread().interrupt(); break; }
                            log.warn("AX production {} stopped",p.id(),ex);
                            jdbc.update("UPDATE ax_video_production_clips SET status='failed' WHERE production_id=? AND status IN ('submitting','processing')",p.id());
                            String message=ex instanceof ResponseStatusException e?e.getReason():ex instanceof IOException?ex.getMessage():"영상 제작 중 서버 오류가 발생했어요.";
                            jdbc.update("UPDATE ax_video_productions SET status='failed',error_message=? WHERE id=?",
                                    message==null?"제작 실패":message.substring(0,Math.min(message.length(),1000)),p.id());
                        }
                    }
                } catch (Exception ex) { log.warn("AX production queue check failed",ex); }
                finally { running.set(false); }
            });
        } catch (RejectedExecutionException ex) { running.set(false); }
    }
    @PreDestroy public void stop() { worker.shutdownNow(); }
    private void advance(Production p) throws IOException,InterruptedException {
        if (jdbc.update("UPDATE ax_video_productions SET status='processing' WHERE id=? AND status IN ('queued','processing')",p.id())==0) {
            // MySQL can report zero for an unchanged value; verify rather than drop active jobs.
            if (query("WHERE id=? AND status='processing'",p.id()).isEmpty()) return;
        }
        List<Clip> list=clips(p.id());
        if (list.size()<clipCount(p.seconds()) || list.size()>12 || list.stream().mapToInt(Clip::seconds).sum()!=p.seconds()) throw new IOException("저장된 장면 목록이 올바르지 않아요.");
        for (int i=0;i<list.size();i++) {
            Clip c=list.get(i);
            if ("completed".equals(c.status())) continue;
            if ("submitting".equals(c.status())) throw conflict("이전 생성 요청의 접수 여부가 불확실해요. 새 요청 전 확인 후 재시도해주세요.");
            Long jobId=c.jobId();
            if (jobId==null) {
                if (!MODEL.equals(env.getProperty("school-ai.video-model","").trim())) throw conflict("Gemini Omni Flash 1.2 모델 설정을 확인해주세요.");
                String data;
                // Every NEW clip starts with an original product photograph, not an AI-generated frame.
                // Legacy in-flight productions retain their previous reference policy.
                if (c.photoIndex()!=null || i==0) {
                    int index=c.photoIndex()==null?0:c.photoIndex();
                    data="data:image/jpeg;base64,"+Base64.getEncoder().encodeToString(Files.readAllBytes(file(p,referenceSuffix(index))));
                } else data=ffmpeg.lastFrame(omni.savedPath(p.projectId(),p.userId(),Objects.requireNonNull(list.get(i-1).jobId())));
                if (jdbc.update("UPDATE ax_video_production_clips SET status='submitting' WHERE production_id=? AND sequence_number=? AND status='queued' AND video_job_id IS NULL",p.id(),c.sequence())!=1) return;
                String prompt=c.prompt();
                if(c.photoIndex()!=null) {
                    String identity="PRODUCT IDENTITY LOCK: use the supplied ORIGINAL product photo as the source of truth for every frame. Preserve the exact shape, proportions, color, material, markings, logo, and number of components. Never replace or redesign the product. If an instruction conflicts with the image, keep the image's product unchanged. Use subtle camera movement and simple lighting; do not invent a new product.\n";
                    prompt=identity+prompt.substring(0,Math.min(prompt.length(),4000-identity.length()));
                }
                Map<String,Object> job=omni.startEncoded(p.projectId(),p.userId(),data,prompt,p.aspect(),c.seconds());
                jobId=((Number)job.get("id")).longValue();
                jdbc.update("UPDATE ax_video_production_clips SET status='processing',video_job_id=? WHERE production_id=? AND sequence_number=?",jobId,p.id(),c.sequence());
                return;
            }
            jdbc.update("UPDATE ax_video_production_clips SET status='processing' WHERE production_id=? AND sequence_number=?",p.id(),c.sequence());
            Map<String,Object> job=omni.status(p.projectId(),p.userId(),jobId,false);
            if ("failed".equals(job.get("status"))) throw conflict("장면 "+c.sequence()+" 생성 실패: "+job.getOrDefault("errorMessage","학교 Gateway 실패"));
            if (!"completed".equals(job.get("status"))) return;
            if (!Boolean.TRUE.equals(job.get("saved"))) job=omni.save(p.projectId(),p.userId(),jobId);
            if (!Boolean.TRUE.equals(job.get("saved"))) throw new IOException("장면 "+c.sequence()+" MP4 저장 실패");
            jdbc.update("UPDATE ax_video_production_clips SET status='completed' WHERE production_id=? AND sequence_number=?",p.id(),c.sequence());
            return;
        }
        List<Path> inputs=new ArrayList<>();
        for (Clip c:list) inputs.add(omni.savedPath(p.projectId(),p.userId(),Objects.requireNonNull(c.jobId())));
        List<Integer> durations=list.stream().map(Clip::seconds).toList();
        if ("photo_preserve".equals(visualMode(p.id()))) {
            List<Path> photos=new ArrayList<>();
            for (Clip c:list) photos.add(file(p,referenceSuffix(Objects.requireNonNull(c.photoIndex()))));
            ffmpeg.mergeWithOriginalPhotos(inputs,photos,durations,p.aspect(),file(p,"-final.mp4"));
        } else ffmpeg.merge(inputs,durations,p.aspect(),file(p,"-final.mp4"));
        jdbc.update("UPDATE ax_video_productions SET status='completed',error_message=NULL WHERE id=?",p.id());
    }
}
