package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxCoachmarkService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ax/coachmarks")
public class AxCoachmarkController {
    private final AxCoachmarkService coachmarks;

    public AxCoachmarkController(AxCoachmarkService coachmarks) {
        this.coachmarks = coachmarks;
    }

    @GetMapping
    public ResponseEntity<List<String>> seen(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(coachmarks.seen(userId));
    }

    @PutMapping("/{guide}")
    public ResponseEntity<Void> remember(@AuthenticationPrincipal Long userId, @PathVariable String guide) {
        coachmarks.remember(userId, guide);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }
}
