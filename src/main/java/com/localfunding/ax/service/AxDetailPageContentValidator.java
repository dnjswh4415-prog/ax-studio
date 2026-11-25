package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.util.List;

/** Storage shape and size checks, shared by drafts and saved versions. */
final class AxDetailPageContentValidator {
    private AxDetailPageContentValidator(){}
    static String checkedContent(JsonMapper json,JsonNode node, boolean finalVersion) {
        if (node == null || !node.isObject() ||
                !List.of("minimal", "warm", "premium").contains(node.path("style").asText("")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "상세페이지 저장 형식이 올바르지 않아요.");
        JsonNode photos = node.path("photos");
        if (!photos.isArray() || photos.size() > 5)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "사진은 최대 5장까지 저장할 수 있어요.");
        for (JsonNode photo : photos) {
            if(!AxDetailPhotoRoles.validStoredRole(photo))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"사진 역할을 확인해주세요.");
            String data = photo.path("data").asText("");
            if (data.length() > 1_000_000 ||
                    !data.matches("^data:image/jpeg;base64,[A-Za-z0-9+/=]+$") ||
                    photo.path("name").asText("").length() > 160)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "사진 데이터가 올바르지 않아요.");
        }
        JsonNode campaign = node.path("result").path("campaignImages");
        if (!campaign.isMissingNode() && !campaign.isNull()) {
            if (!campaign.isArray() || campaign.size() > 8)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "광고 이미지는 최대 8장입니다.");
            java.util.Set<String> roles = new java.util.HashSet<>();
            for (JsonNode asset : campaign) {
                String role = asset.path("role").asText("");
                String data = asset.path("data").asText("");
                if (!List.of("hero","story","detail","mood","benefit","scale","routine","finish").contains(role) || !roles.add(role) ||
                    data.length() > 600_000 || !data.matches("^data:image/jpeg;base64,[A-Za-z0-9+/=]+$"))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "광고 이미지 형식이 올바르지 않아요.");
            }
        }
        if (finalVersion) {
            JsonNode result = node.path("result");
            if (photos.isEmpty() || !result.isObject() ||
                    result.path("headline").asText("").isBlank() ||
                    !result.path("sections").isArray())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "완성된 상세페이지를 저장할 수 없어요.");
        }
        String serialized = json.writeValueAsString(node);
        if (serialized.length() > 10_500_000)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "첨부 사진 용량이 너무 커요.");
        return serialized;
    }
}
