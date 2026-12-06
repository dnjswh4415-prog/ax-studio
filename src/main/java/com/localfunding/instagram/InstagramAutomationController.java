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
    private final InstagramGeneration generation;
    private final InstagramCardImages cardImages;
    public InstagramAutomationController(InstagramAssets assets,InstagramAccess access,InstagramPublications publications,InstagramGeneration generation,InstagramCardImages cardImages) {
        this.assets=assets;this.access=access;this.publications=publications;
        this.generation=generation;this.cardImages=cardImages;
    }
    @PostMapping(value="/api/ax/projects/{project}/instagram/card-images",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadCardImage(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestPart("file") MultipartFile file) throws IOException {return ResponseEntity.status(HttpStatus.CREATED).body(assets.uploadCardImage(project,user,file));}
    @GetMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}/original-images")
    public Map<String,Object> originals(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id,@RequestParam(required=false) String cardId) throws IOException {return cardImages.originals(project,user,id,cardId);}
    @PostMapping("/api/ax/projects/{project}/instagram/card-images/apply")
    public Map<String,String> applyCardImage(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramCardImages.Apply request) throws IOException {return cardImages.apply(project,user,request);}
    @PostMapping(value="/api/ax/projects/{project}/instagram/assets",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestPart("file") MultipartFile file,@RequestParam(defaultValue="false") boolean source,@RequestParam(required=false) String replace) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED).body(assets.upload(project,user,file,source,replace));
    }
    @GetMapping("/api/ax/projects/{project}/instagram/assets")
    public List<Map<String,Object>> sources(@PathVariable long project,@AuthenticationPrincipal Long user){return assets.sources(project,user);}
    @PostMapping("/api/ax/projects/{project}/instagram/assets/selection")
    public Map<String,Object> selectSources(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramAssets.Selection request) throws IOException {return assets.select(project,user,request);}
    @GetMapping("/api/ax/projects/{project}/instagram/assets/{id}/file")
    public ResponseEntity<org.springframework.core.io.Resource> source(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) throws IOException {
        var path=assets.sourcePath(project,user,id);
        return ResponseEntity.ok().contentType(path.toString().endsWith(".png")?MediaType.IMAGE_PNG:MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore()).header("X-Content-Type-Options","nosniff")
            .body(new org.springframework.core.io.FileSystemResource(path));
    }
    @DeleteMapping("/api/ax/projects/{project}/instagram/assets/{id}")
    public ResponseEntity<Void> deleteSource(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) throws IOException {assets.removeSource(project,user,id);return ResponseEntity.noContent().build();}
    @GetMapping("/api/ax/projects/{project}/instagram/assets/{id}/generated-file")
    public ResponseEntity<org.springframework.core.io.Resource> generatedImage(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) throws IOException {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore()).header("X-Content-Type-Options","nosniff")
            .body(new org.springframework.core.io.FileSystemResource(assets.generatedPath(project,user,id)));
    }
    @GetMapping("/api/instagram/media/{id}")
    public ResponseEntity<org.springframework.core.io.Resource> media(@PathVariable String id,@RequestParam long expires,@RequestParam String signature) throws IOException {
        var path=assets.signedPath(id,expires,signature);
        return ResponseEntity.ok().contentType(path.toString().endsWith(".mp4")?MediaType.valueOf("video/mp4"):MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options","nosniff").body(new org.springframework.core.io.FileSystemResource(path));
    }
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/capabilities")
    public Map<String,Object> capabilities(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return access.capabilities(project,user,account);}
    @PostMapping("/api/ax/projects/{project}/instagram/contents/generate")
    public ResponseEntity<?> generate(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramGeneration.Request request) {return ResponseEntity.accepted().body(generation.create(project,user,request));}
    @GetMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}")
    public Map<String,Object> generation(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.get(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}/cancel")
    public Map<String,Object> cancelGeneration(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.cancel(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}/retry")
    public Map<String,Object> retryGeneration(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.retry(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/image-revisions")
    public ResponseEntity<?> reviseImages(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramGeneration.Revision request) {return ResponseEntity.accepted().body(generation.revise(project,user,request));}
    @PostMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}/apply")
    public Map<String,String> applyImages(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.approveRevision(project,user,id);}
    @PostMapping("/api/ax/projects/{project}/instagram/caption-revisions")
    public tools.jackson.databind.JsonNode caption(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestBody InstagramGeneration.CaptionRequest request) {return generation.reviseCaption(project,user,request);}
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
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException error) {
        int status=error.getStatusCode().value();String code=switch(status){case 401->"TOKEN_EXPIRED";case 403->"PERMISSION_DENIED";case 409->"CONFLICT";case 429->"RATE_LIMIT";case 503->"NOT_CONFIGURED";default->"INSTAGRAM_REQUEST_FAILED";};
        // An expired Meta token must not be mistaken for an expired AX login JWT.
        return ResponseEntity.status(status==401?409:status).cacheControl(CacheControl.noStore()).body(Map.of("status",status==401?409:status,"code",code,
                "message",Objects.toString(error.getReason(),"Instagram 요청을 처리하지 못했습니다."),"retryable",Set.of(429,502,503).contains(status)));
    }
}
