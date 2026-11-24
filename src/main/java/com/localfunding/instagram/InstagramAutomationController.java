package com.localfunding.instagram;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.util.*;

@RestController
public class InstagramAutomationController {
    private final InstagramAssets assets;private final InstagramAccess access;private final InstagramPublications publications;
    private final InstagramGeneration generation;
    public InstagramAutomationController(InstagramAssets assets,InstagramAccess access,InstagramPublications publications,InstagramGeneration generation) {
        this.assets=assets;this.access=access;this.publications=publications;
        this.generation=generation;
    }
    @PostMapping(value="/api/ax/projects/{project}/instagram/assets",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(@PathVariable long project,@AuthenticationPrincipal Long user,@RequestPart("file") MultipartFile file) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED).body(assets.upload(project,user,file));
    }
    @GetMapping("/api/instagram/media/{id}")
    public ResponseEntity<org.springframework.core.io.Resource> media(@PathVariable String id,@RequestParam long expires,@RequestParam String signature) throws IOException {
        var path=assets.signedPath(id,expires,signature);
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options","nosniff").body(new org.springframework.core.io.FileSystemResource(path));
    }
    @GetMapping("/api/ax/projects/{project}/instagram/accounts/{account}/capabilities")
    public Map<String,Object> capabilities(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable long account) {return access.capabilities(project,user,account);}
    @GetMapping("/api/ax/projects/{project}/instagram/assets/{id}")
    public ResponseEntity<org.springframework.core.io.Resource> original(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) throws IOException {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore())
            .body(new org.springframework.core.io.FileSystemResource(assets.ownedPath(project,user,id)));
    }
    @PostMapping("/api/ax/projects/{project}/instagram/generation-jobs/{id}/cancel")
    public Map<String,Object> cancelGeneration(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return generation.cancel(project,user,id);}
    @DeleteMapping("/api/ax/projects/{project}/instagram/assets/{id}")
    public Map<String,Boolean> deleteAsset(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) throws IOException {assets.delete(project,user,id);return Map.of("deleted",true);}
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
    @PostMapping("/api/ax/projects/{project}/instagram/publications/{id}/retry")
    public Map<String,Object> retry(@PathVariable long project,@AuthenticationPrincipal Long user,@PathVariable String id) {return publications.retry(project,user,id);}
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException error) {
        int status=error.getStatusCode().value();String code=switch(status){case 401->"TOKEN_EXPIRED";case 403->"PERMISSION_DENIED";case 409->"CONFLICT";case 429->"RATE_LIMIT";case 503->"NOT_CONFIGURED";default->"INSTAGRAM_REQUEST_FAILED";};
        // An expired Meta token must not be mistaken for an expired AX login JWT.
        return ResponseEntity.status(status==401?409:status).cacheControl(CacheControl.noStore()).body(Map.of("status",status==401?409:status,"code",code,
                "message",Objects.toString(error.getReason(),"Instagram 요청을 처리하지 못했습니다."),"retryable",Set.of(429,502,503).contains(status)));
    }
}
