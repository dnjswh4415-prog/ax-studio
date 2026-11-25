package com.localfunding.ax.controller;
import com.localfunding.ax.service.AxDetailVideoService;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/detail-page/video")
public class AxDetailVideoController {
    private final AxDetailVideoService service;
    public AxDetailVideoController(AxDetailVideoService service){this.service=service;}
    @GetMapping("/latest")
    public Map<String,Object> latest(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@RequestParam String approvalId){return service.latest(projectId,userId,approvalId);}
    @PostMapping
    public Map<String,Object> start(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@RequestBody Map<String,String> body){return service.start(projectId,userId,body.get("approvalId"));}
    @GetMapping("/{id}")
    public Map<String,Object> status(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id){return service.status(projectId,userId,id);}
    @PostMapping("/{id}/save")
    public Map<String,Object> save(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id){return service.save(projectId,userId,id);}
    @GetMapping("/{id}/gif")
    public ResponseEntity<byte[]> gif(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id){return service.gif(projectId,userId,id);}
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@PathVariable long id){return service.download(projectId,userId,id);}
}
