package com.localfunding.common.file;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class LocalFileStorageService {

    /*
     * 최대 이미지 크기
     *
     * 10MB
     */
    private static final long MAX_FILE_SIZE =
            10L * 1024 * 1024;


    /*
     * application.yml에서 설정
     *
     * 기본값:
     * uploads
     */
    private final Path uploadRoot;


    public LocalFileStorageService(
            @Value("${app.upload.dir:uploads}")
            String uploadDir
    ) {

        this.uploadRoot =
                Paths.get(uploadDir)
                        .toAbsolutePath()
                        .normalize();
    }


    /*
     * =========================================
     * 프로젝트 이미지 저장
     * =========================================
     */
    public String storeProjectImage(

            Long projectId,

            String imageType,

            MultipartFile file

    ) {

        validateFile(file);


        String extension =
                getExtension(
                        file.getContentType()
                );


        /*
         * 사용자가 보낸 원본 파일명을
         * 그대로 사용하지 않는다.
         *
         * 이유:
         * - 한글 문제
         * - 중복 파일명
         * - 특수문자
         * - 경로 조작 공격
         *
         * UUID로 서버 파일명을 새로 만든다.
         */
        String fileName =
                UUID.randomUUID()
                        + "."
                        + extension;


        /*
         * 예:
         *
         * uploads
         * └─ projects
         *    └─ 1
         *       └─ main
         */
        Path directory =
                uploadRoot
                        .resolve("projects")
                        .resolve(
                                projectId.toString()
                        )
                        .resolve(imageType)
                        .normalize();


        /*
         * 혹시라도 저장 경로가
         * uploads 밖으로 벗어나는 것을 방지
         */
        if (!directory.startsWith(
                uploadRoot
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "잘못된 파일 저장 경로입니다."
            );
        }


        Path target =
                directory
                        .resolve(fileName)
                        .normalize();


        try {

            Files.createDirectories(
                    directory
            );


            try (
                    InputStream inputStream =
                            file.getInputStream()
            ) {

                Files.copy(
                        inputStream,
                        target,
                        StandardCopyOption
                                .REPLACE_EXISTING
                );
            }

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "이미지 저장에 실패했습니다."
            );
        }


        /*
         * DB에는 실제 Windows 경로가 아니라
         * 웹에서 접근할 URL 저장
         *
         * 예:
         * /uploads/projects/1/main/uuid.jpg
         */
        return "/uploads/projects/"
                + projectId
                + "/"
                + imageType
                + "/"
                + fileName;
    }


    // =========================================
    // 파일 검증
    // =========================================

    private void validateFile(
            MultipartFile file
    ) {

        if (file == null
                || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "이미지 파일을 선택해주세요."
            );
        }


        /*
         * 크기 검사
         */
        if (file.getSize()
                > MAX_FILE_SIZE) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "이미지는 최대 10MB까지 업로드할 수 있습니다."
            );
        }


        String contentType =
                file.getContentType();


        /*
         * 1차에서는 JPG / PNG만 허용
         *
         * WEBP는 나중에 추가 가능
         */
        if (!"image/jpeg".equals(contentType)
                && !"image/png".equals(contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "JPG 또는 PNG 이미지만 업로드할 수 있습니다."
            );
        }


        /*
         * Content-Type만 믿지 않고
         * 실제로 이미지로 읽히는지도 확인한다.
         */
        try (
                InputStream inputStream =
                        file.getInputStream()
        ) {

            BufferedImage image =
                    ImageIO.read(
                            inputStream
                    );


            if (image == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "정상적인 이미지 파일이 아닙니다."
                );
            }


            /*
             * 지나치게 큰 해상도 제한
             */
            if (image.getWidth() > 12000
                    || image.getHeight() > 12000) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "이미지 해상도가 너무 큽니다."
                );
            }

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "이미지 파일을 확인할 수 없습니다."
            );
        }
    }


    // =========================================
    // Content-Type → 확장자
    // =========================================

    private String getExtension(
            String contentType
    ) {

        if ("image/jpeg".equals(
                contentType
        )) {

            return "jpg";
        }


        if ("image/png".equals(
                contentType
        )) {

            return "png";
        }


        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "지원하지 않는 이미지 형식입니다."
        );
    }
}