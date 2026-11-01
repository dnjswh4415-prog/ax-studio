package com.localfunding.creator.dto;

import com.localfunding.creator.entity.CreatorType;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProjectCreatorInfoUpdateRequest(

        @Size(max = 1000)
        String profileImageUrl,


        @Size(max = 100)
        String creatorName,


        @Size(max = 1000)
        String introduction,


        @Size(max = 1000)
        String website,


        @Size(max = 1000)
        String snsUrl,


        CreatorType creatorType,


        @Size(max = 100)
        String accountHolder,


        @Size(max = 100)
        String bankName,


        /*
         * 숫자와 - 허용
         *
         * null이면 기존 값 유지
         */
        @Pattern(
                regexp = "^[0-9-]{6,30}$",
                message = "계좌번호 형식이 올바르지 않습니다."
        )
        String accountNumber

) {
}