package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxVideoProductionService;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/ai-video/productions")
public class AxVideoProductionController {
    private final AxVideoProductionService service;
    private final JsonMapper json;
    public AxVideoProductionController(AxVideoProductionService service,JsonMapper json) {
        this.service=service; this.json=json;
    }
    @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String,Object> start(@PathVariable long projectId,@AuthenticationPrincipal Long userId,
            @RequestPart(value="photos",required=false) List<MultipartFile> photos,
            @RequestPart(value="photo",required=false) MultipartFile photo,@RequestParam int durationSeconds,
            @RequestParam(defaultValue="16:9") String aspectRatio,@RequestParam String prompts,
            @RequestParam(defaultValue="ai_motion") String visualMode) {
        if (prompts.length()>60000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"장면 설명이 너무 길어요.");
        List<String> list;
        try {
            var node=json.readTree(prompts);
            if (!node.isArray()) throw new IllegalArgumentException();
            list=new ArrayList<>();
            for (var item:node) {
                if (!item.isString()) throw new IllegalArgumentException();
                list.add(item.asText());
            }
        } catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"장면 설명 형식이 올바르지 않아요."); }
        return service.start(projectId,userId,photos!=null&&!photos.isEmpty()?photos:photo!=null?List.of(photo):List.of(),durationSeconds,aspectRatio,list,visualMode);
    }
    @GetMapping("/latest")
    public Map<String,Object> latest(@PathVariable long projectId,@AuthenticationPrincipal Long userId) {
        return service.latest(projectId,userId);
    }
    @GetMapping("/{id}")
    public Map<String,Object> status(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id) {
        return service.status(projectId,userId,id);
    }
    @PostMapping("/{id}/retry")
    public Map<String,Object> retry(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id) {
        return service.retry(projectId,userId,id);
    }
    @PostMapping("/{id}/remerge")
    public Map<String,Object> remerge(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id) {
        return service.remerge(projectId,userId,id);
    }
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id) throws IOException {
        return service.download(projectId,userId,id);
    }
}
