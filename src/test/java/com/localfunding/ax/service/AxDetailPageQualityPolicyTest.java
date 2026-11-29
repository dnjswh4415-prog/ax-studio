package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class AxDetailPageQualityPolicyTest {
    static Map<String,Object> section(String purpose,String module,String role,int slot,String key){
        var s=new LinkedHashMap<String,Object>();
        s.put("purpose",purpose);s.put("module",module);s.put("imageRole",role);s.put("imageSlot",slot);s.put("evidenceKeys",List.of(key));return s;
    }
    @Test void infographicNeverBecomesProductAndPhotoRoleMustMatch(){
        var roles=List.of("info","hero","detail","usage");
        assertEquals(List.of(1,2,3),AxDetailPhotoRoles.productSlots(roles,List.of(0,1,2,3),0));
        var detail=section("detail","zoom","detail",0,"differentiation");
        var use=section("use","story","detail",2,"use_case");
        var scent=section("benefit","sensory","mood",2,"extra_0");
        var spec=section("detail","specs","scale",-1,"dimensions");
        var rows=new ArrayList<>(List.of(detail,use,scent,spec));
        assertEquals(1,AxDetailPageQualityPolicy.compact(rows,roles,List.of(1,2,3),1));
        assertEquals(2,detail.get("imageSlot"));assertEquals("none",detail.get("imageRole"));
        assertEquals(3,use.get("imageSlot"));assertEquals("none",use.get("imageRole"));
        assertEquals(-1,scent.get("imageSlot"));assertEquals("mood",scent.get("imageRole"));
        assertFalse(rows.contains(spec));
    }
    @Test void ratiosDependOnPhotographicRole(){
        assertEquals("3:4",AxDetailPageQualityPolicy.aspect("hero"));
        assertEquals("1:1",AxDetailPageQualityPolicy.aspect("detail"));
        assertEquals("4:3",AxDetailPageQualityPolicy.aspect("story"));
        assertFalse(AxDetailPageQualityPolicy.roleMatches("detail","use","story"));
        assertFalse(AxDetailPageQualityPolicy.roleMatches("mood","detail","zoom"));
    }
}
