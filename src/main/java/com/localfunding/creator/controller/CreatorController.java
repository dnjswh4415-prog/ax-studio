package com.localfunding.creator.controller;

import com.localfunding.creator.dto.CreatorCreateRequest;
import com.localfunding.creator.dto.CreatorResponse;
import com.localfunding.creator.service.CreatorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/creators")
@RequiredArgsConstructor
public class CreatorController {

    private final CreatorService creatorService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CreatorResponse createCreator(
            Authentication authentication,
            @Valid @RequestBody CreatorCreateRequest request
    ) {

        /*
         * JwtAuthenticationFilter에서 principal에
         * userId를 저장했기 때문에 여기서 가져올 수 있다.
         */
        Long userId =
                (Long) authentication.getPrincipal();

        return creatorService.createCreator(
                userId,
                request
        );
    }
}