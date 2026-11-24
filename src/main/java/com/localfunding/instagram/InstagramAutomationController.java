package com.localfunding.instagram;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.util.*;

@RestController
public class InstagramAutomationController {
    private final java.util.concurrent.ScheduledExecutorService events=java.util.concurrent.Executors.newScheduledThreadPool(2,
            Thread.ofPlatform().daemon().name("instagram-progress-",0).factory());
    private final InstagramAssets assets;private final InstagramAccess access;private final InstagramPublications publications;
    private final InstagramInsights insights;private final InstagramWebhooks webhooks;
    private final InstagramGeneration generation;
    public InstagramAutomationController(InstagramAssets assets,InstagramAccess access,InstagramPublications publications,InstagramInsights insights,InstagramWebhooks webhooks,InstagramGeneration generation) {
        this.assets=assets;this.access=access;this.publications=publications;this.insights=insights;this.webhooks=webhooks;
        this.generation=generation;
    }
    @PostMapping(value="/api/ax/projects/{project}/instagram/assets",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestPart("file") MultipartFile file) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED).body(assets.upload(project,user,file));
    }
    @GetMapping("/api/instagram/media/{id}")
    public ResponseEntity<org.springframework.core.io.Resource> media(@PathVariable String id,@RequestParam long expires,@RequestParam String signature) throws IOException {
        var path=assets.signedPath(id,expires,signature);
        return ResponseEntity.ok().contentType(path.toString().endsWith(".mp4")?MediaType.valueOf("video/mp4"):MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options","nosniff").body(new org.springframework.core.io.FileSystemResource(path));
    }
    @GetMapping(value="/api/instagram/webhook",produces=MediaType.TEXT_PLAIN_VALUE)
    public String verify(@RequestParam(name="hub.mode",required=false) String mode,
                         @RequestParam(name="hub.verify_token",required=false) String token,
                         @RequestParam(name="hub.challenge",required=false) String challenge) {return webhooks.verify(mode,token,challenge);}
    @PostMapping("/api/instagram/webhook")
    public Map<String,Boolean> receive(HttpServletRequest request,@RequestHeader(name="X-Hub-Signature-256",required=false) String signature) throws IOException {
        byte[] body=request.getInputStream().readNBytes(262145);webhooks.receive(body,signature);return Map.of("received",true);
    }
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/capabilities")
    public Map<String,Object> capabilities(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return access.capabilities(project,user,account);}
    @PostMapping("/api/ax/projects/{project}/instagram/contents/generate")
    public ResponseEntity<?> generate(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramGeneration.Request request) {return ResponseEntity.accepted().body(generation.create(project,user,request));}
    @GetMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}")
    public Map<String,Object> generation(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.get(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/publications")
    public ResponseEntity<?> create(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramPublications.Request body) {
        return ResponseEntity.accepted().body(publications.create(project,user,body));
    }
    @GetMapping("/api/ax/projects/{project}/instagram/publications")
    public List<Map<String,Object>> list(@PathVariable long project,@AuthenticationPrincipal Long user) {return publications.list(project,user);}
    @GetMapping("/api/ax/projects/{project}/instagram/publications/{id}")
    public Map<String,Object> get(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return publications.get(project,user,id);}
    @GetMapping(value="/api/ax/projects/{project}/instagram/publications/{id}/events",produces=MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter progress(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {
        publications.get(project,user,id);
        var emitter=new org.springframework.web.servlet.mvc.method.annotation.SseEmitter(300000L);
        var future=events.scheduleWithFixedDelay(()->{
            try {
                var status=publications.get(project,user,id);
                emitter.send(org.springframework.web.servlet.mvc.method.annotation.SseEmitter.event().name("publication").data(status));
                if(Set.of("PUBLISHED","FAILED","CANCELLED","UNKNOWN").contains(String.valueOf(status.get("status")))) emitter.complete();
            } catch(Exception ex) {emitter.completeWithError(ex);}
        },0,5,java.util.concurrent.TimeUnit.SECONDS);
        emitter.onCompletion(()->future.cancel(false));emitter.onTimeout(()->future.cancel(false));emitter.onError(error->future.cancel(false));
        return emitter;
    }
    @DeleteMapping("/api/ax/projects/{project}/instagram/publications/{id}/schedule")
    public Map<String,Object> cancel(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return publications.cancel(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/publications/{id}/retry")
    public Map<String,Object> retry(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return publications.retry(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/publications/{id}/reconcile")
    public Map<String,Object> reconcile(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return publications.reconcile(project,user,id);}
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/media")
    public Map<String,Object> cached(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return insights.cached(project,user,account);}
    @PostMapping("/api/ax/projects/{project}/instagram/accounts/{account}/sync")
    public ResponseEntity<?> sync(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return ResponseEntity.accepted().body(insights.sync(project,user,account));}
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/rules")
    public Map<String,Object> rules(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return webhooks.rules(project,user,account);}
    @PutMapping("/api/ax/projects/{project}/instagram/accounts/{account}/rules")
    public Map<String,Object> rules(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account,@RequestBody InstagramWebhooks.Rules rules) {return webhooks.saveRules(project,user,account,rules);}
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/events")
    public List<Map<String,Object>> events(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return webhooks.events(project,user,account);}
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException error) {
        int status=error.getStatusCode().value();String code=switch(status){case 401->"TOKEN_EXPIRED";case 403->"PERMISSION_DENIED";case 409->"CONFLICT";case 429->"RATE_LIMIT";case 503->"NOT_CONFIGURED";default->"INSTAGRAM_REQUEST_FAILED";};
        // An expired Meta token must not be mistaken for an expired AX login JWT.
        return ResponseEntity.status(status==401?409:status).cacheControl(CacheControl.noStore()).body(Map.of("status",status==401?409:status,"code",code,
                "message",Objects.toString(error.getReason(),"Instagram 요청을 처리하지 못했습니다."),"retryable",Set.of(429,502,503).contains(status)));
    }
}
