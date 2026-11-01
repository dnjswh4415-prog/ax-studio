package com.localfunding.auth.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/test")
public class RoleTestController {

    // 로그인만 되어 있으면 접근할 수 있는 API
    @GetMapping("/login")
    public String loginUser() {
        return "로그인 사용자 접근 성공";
    }

    // CREATOR 권한 테스트용
    @GetMapping("/creator")
    public String creator() {
        return "창작자 접근 성공";
    }

    // ADMIN 권한 테스트용
    @GetMapping("/admin")
    public String admin() {
        return "관리자 접근 성공";
    }
}