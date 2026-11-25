package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageSkillTest {
    private final JsonMapper json=JsonMapper.builder().build();
    @Test void selectsCategoryRulesAndBundledTokens() {
        var fragrance=AxDetailPageSkill.planningRules(Map.of("product_name","시그니처 향수"));
        assertTrue(fragrance.contains("# 향수 지침"));
        assertTrue(fragrance.contains("# 디자인과 사진 규칙"));
        assertTrue(fragrance.contains("baseViewportPx"));
        assertEquals("2.0",AxDetailPageSkill.VERSION);
        assertTrue(fragrance.contains("# V2 판매용 아트디렉션"));
        assertTrue(fragrance.contains("# V2 완성 결과 검수표"));
        assertFalse(AxDetailPageSkill.planningRules(Map.of("product_name","도자기 컵")).contains("# 향수 지침"));
    }
    private ObjectNode draft() {
        var d=json.createObjectNode().put("style","warm");
        d.putArray("photos").addObject().put("data","data:image/jpeg;base64,AAAA");
        var result=d.putObject("result").put("aiGenerated",true).put("headline","상품");
        result.putArray("sections").addObject().put("title","상품 설명");
        result.putArray("imageRoles").add("hero").add("detail");
        return d;
    }
    @Test void rejectsUnapprovedWrongRoleAndWrongReference() {
        var d=draft();
        var photos=List.of("data:image/jpeg;base64,AAAA");
        assertThrows(ResponseStatusException.class,()->AxDetailPageApproval.requireImage(d,"old","hero",photos));
        AxDetailPageApproval.validateRoles(d,List.of("hero"));
        assertThrows(ResponseStatusException.class,()->AxDetailPageApproval.validateRoles(d,List.of("routine")));
        d.put("planApproved",true).put("approvalId","new");
        d.putArray("approvedRoles").add("hero");
        assertDoesNotThrow(()->AxDetailPageApproval.requireImage(d,"new","hero",photos));
        assertThrows(ResponseStatusException.class,()->AxDetailPageApproval.requireImage(d,"old","hero",photos));
        assertThrows(ResponseStatusException.class,()->AxDetailPageApproval.requireImage(d,"new","detail",photos));
        assertThrows(ResponseStatusException.class,()->AxDetailPageApproval.requireImage(d,"new","hero",List.of("data:image/jpeg;base64,BBBB")));
    }
    @Test void planEditsInvalidateApprovalWhileGeneratedAssetsDoNot() {
        var old=draft();
        var updated=(ObjectNode)old.deepCopy();
        ((ObjectNode)updated.path("result")).putArray("campaignImages").addObject().put("role","hero");
        assertTrue(AxDetailPageApproval.samePlan(old,updated));
        ((ObjectNode)updated.path("result")).put("headline","다른 상품");
        assertFalse(AxDetailPageApproval.samePlan(old,updated));
        var photosChanged=(ObjectNode)old.deepCopy();
        ((ObjectNode)photosChanged.path("photos").get(0)).put("data","data:image/jpeg;base64,BBBB");
        assertFalse(AxDetailPageApproval.samePlan(old,photosChanged));
    }
}
