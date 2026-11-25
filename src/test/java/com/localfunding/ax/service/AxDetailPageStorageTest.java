package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageStorageTest {
    @Test void allEightCampaignRolesCanBeSaved() {
        var json=JsonMapper.builder().build();
        var service=new AxDetailPageService(null,json,null,null,null);
        var draft=json.createObjectNode().put("style","warm").put("planApproved",true);
        draft.putArray("photos").addObject().put("name","product").put("data","data:image/jpeg;base64,AAAA");
        var result=draft.putObject("result").put("headline","상품");
        result.putArray("sections");
        var assets=result.putArray("campaignImages");
        for(String role:java.util.List.of("hero","story","detail","mood","benefit","scale","routine","finish"))
            assets.addObject().put("role",role).put("data","data:image/jpeg;base64,BBBB");
        assertDoesNotThrow(()->service.checkedContent(draft,true));
        assets.addObject().put("role","unknown").put("data","data:image/jpeg;base64,BBBB");
        assertThrows(ResponseStatusException.class,()->service.checkedContent(draft,true));
        assets.remove(8);assets.remove(7);
        assets.addObject().put("role","hero").put("data","data:image/jpeg;base64,BBBB");
        assertThrows(ResponseStatusException.class,()->service.checkedContent(draft,true));
    }
}
