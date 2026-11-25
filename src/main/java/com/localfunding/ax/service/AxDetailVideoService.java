package com.localfunding.ax.service;

import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import java.util.*;

@Service
public class AxDetailVideoService {
    static final int SECONDS=5;
    private final AxDetailPageService detail;
    private final AxOmniVideoService omni;
    private final JdbcTemplate jdbc;
    private final AxVideoFfmpegService ffmpeg;
    private final java.util.concurrent.Semaphore gifSlots=new java.util.concurrent.Semaphore(2);
    public AxDetailVideoService(AxDetailPageService detail,AxOmniVideoService omni,JdbcTemplate jdbc,AxVideoFfmpegService ffmpeg){
        this.detail=detail;this.omni=omni;this.jdbc=jdbc;this.ffmpeg=ffmpeg;
    }
    public Map<String,Object> latest(long projectId,Long userId,String approvalId){
        detail.draft(projectId,userId); // existing ownership guard
        if(approvalId==null||approvalId.isBlank())return Map.of("found",false);
        var ids=jdbc.queryForList("""
            SELECT d.job_id FROM ax_detail_video_jobs d JOIN ax_ai_video_jobs j ON j.id=d.job_id
            WHERE j.ax_project_id=? AND j.user_id=? AND d.approval_id=? ORDER BY d.job_id DESC LIMIT 1
            """,Long.class,projectId,userId,approvalId);
        return ids.isEmpty()?Map.of("found",false):Map.of("found",true,"jobId",ids.getFirst());
    }
    @Transactional
    public Map<String,Object> start(long projectId,Long userId,String approvalId){
        detail.draft(projectId,userId);
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",Long.class,projectId,userId);
        Object content=detail.draft(projectId,userId).get("content");
        if(!(content instanceof JsonNode draft)||!AxDetailPageApproval.approved(draft,approvalId))
            throw AxDetailPageApproval.conflict("현재 상세페이지 기획안을 먼저 승인해주세요.");
        Map<String,Object> config=omni.config(projectId,userId);
        if(!Boolean.TRUE.equals(config.get("enabled"))||
           !"google/gemini-omni-flash/v1.2".equals(config.get("model")))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Gemini Omni Flash 1.2 영상 설정을 확인해주세요.");
        Integer active=jdbc.queryForObject("SELECT COUNT(*) FROM ax_video_productions WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')",Integer.class,projectId,userId);
        if(active!=null&&active>0)throw AxDetailPageApproval.conflict("유튜브 영상 제작을 먼저 완료해주세요.");
        List<String> photos=new ArrayList<>();
        for(JsonNode photo:draft.path("photos"))if(!photo.path("excluded").asBoolean(false)&&photo.path("data").asText("").startsWith("data:image/jpeg;base64,"))photos.add(photo.path("data").asText());
        if(photos.isEmpty())throw AxDetailPageApproval.conflict("실제 상품 사진을 등록해주세요.");
        int hero=draft.path("result").path("design").path("heroSlot").asInt(0);
        var refs=AxDetailPhotoRoles.references(draft);
        String photo=refs!=null?refs.images().getFirst():photos.get(Math.max(0,Math.min(photos.size()-1,hero)));
        String prompt="A five-second premium product commercial, one continuous shot. Use the supplied ORIGINAL product image as the identity reference. Keep the same exact product, shape, proportions, color, material, cap, label and logo from start to finish. Gentle slow camera push-in, restrained natural light, no cuts, no morphing, no new objects, no invented letters or captions. No dialogue or music. Do not change the product design.";
        Map<String,Object> job=omni.startEncoded(projectId,userId,photo,prompt,"16:9",SECONDS);
        jdbc.update("INSERT INTO ax_detail_video_jobs(job_id,approval_id) VALUES (?,?)",((Number)job.get("id")).longValue(),approvalId);
        return job;
    }
    private void requireJob(long projectId,Long userId,long id){
        detail.draft(projectId,userId);
        Integer count=jdbc.queryForObject("""
            SELECT COUNT(*) FROM ax_detail_video_jobs d JOIN ax_ai_video_jobs j ON j.id=d.job_id
            WHERE j.id=? AND j.ax_project_id=? AND j.user_id=?
            """,Integer.class,id,projectId,userId);
        if(count==null||count==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"상세페이지 영상이 없어요.");
    }
    public Map<String,Object> status(long projectId,Long userId,long id){requireJob(projectId,userId,id);return omni.status(projectId,userId,id,false);}
    public Map<String,Object> save(long projectId,Long userId,long id){requireJob(projectId,userId,id);return omni.save(projectId,userId,id);}
    public ResponseEntity<Resource> download(long projectId,Long userId,long id){requireJob(projectId,userId,id);return omni.download(projectId,userId,id);}
    public ResponseEntity<byte[]> gif(long projectId,Long userId,long id){
        requireJob(projectId,userId,id);
        var source=omni.savedPath(projectId,userId,id);
        if(!gifSlots.tryAcquire())throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"다른 GIF 변환이 진행 중이에요.");
        try{
            byte[] bytes=ffmpeg.loopingGif(source);
            return ResponseEntity.ok().contentType(MediaType.IMAGE_GIF).contentLength(bytes.length)
                .header(HttpHeaders.CACHE_CONTROL,"no-store")
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"ax-detail-product-5s.gif\"").body(bytes);
        }catch(java.io.IOException ex){throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"GIF 변환에 실패했어요.",ex);}
        catch(InterruptedException ex){Thread.currentThread().interrupt();throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"GIF 변환이 중단됐어요.",ex);}
        finally{gifSlots.release();}
    }
}
