package com.localfunding.creator.dto;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.entity.CreatorSettlementAccount;
import com.localfunding.creator.entity.CreatorType;

public record ProjectCreatorInfoResponse(

        Long creatorId,

        String profileImageUrl,
        String creatorName,
        String introduction,

        String email,
        String phone,

        String website,
        String snsUrl,

        CreatorType creatorType,

        String accountHolder,
        String bankName,
        String accountNumber

) {

    public static ProjectCreatorInfoResponse from(

            Creator creator,
            CreatorSettlementAccount account

    ) {

        return new ProjectCreatorInfoResponse(

                creator.getId(),

                creator.getProfileImageUrl(),
                creator.getCreatorName(),
                creator.getIntroduction(),

                creator.getUser().getEmail(),
                creator.getUser().getPhone(),

                creator.getWebsite(),
                creator.getSnsUrl(),

                creator.getCreatorType(),

                account == null
                        ? null
                        : account.getAccountHolder(),

                account == null
                        ? null
                        : account.getBankName(),

                account == null
                        ? null
                        : maskAccountNumber(
                        account.getAccountNumber()
                )
        );
    }


    // =========================================
    // 계좌번호 마스킹
    // =========================================

    private static String maskAccountNumber(
            String accountNumber
    ) {

        if (accountNumber == null
                || accountNumber.isBlank()) {

            return null;
        }


        /*
         * 응답에서는 - 제거
         */
        String number =
                accountNumber.replace(
                        "-",
                        ""
                );


        /*
         * 너무 짧은 값 방어
         */
        if (number.length() <= 4) {

            return "*".repeat(
                    number.length()
            );
        }


        int hiddenLength =
                number.length() - 4;


        return "*".repeat(
                hiddenLength
        ) + number.substring(
                hiddenLength
        );
    }
}