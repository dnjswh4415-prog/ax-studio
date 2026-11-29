package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPhotoRolesTest {
    @Test void moodNeverBecomesProductAndExplicitPhotosCannotBeDropped(){
        var roles=List.of("mood","hero","detail","usage");
        var products=AxDetailPhotoRoles.productSlots(roles,List.of(0,1),0);
        assertEquals(List.of(1,2,3),products);
        assertEquals(1,AxDetailPhotoRoles.hero(roles,products,0));
        assertEquals(List.of(0),AxDetailPhotoRoles.moodSlots(roles));
        assertThrows(ResponseStatusException.class,()->AxDetailPhotoRoles.validate(List.of("mood"),1));
    }
    @Test void referenceOrderUsesRealProductFirstAndAllDesignatedMoodPhotos(){
        var d=JsonMapper.builder().build().createObjectNode();
        var photos=d.putArray("photos");
        photos.addObject().put("role","mood").put("data","fruit");
        photos.addObject().put("role","exclude").put("excluded",true).put("data","ignored");
        photos.addObject().put("role","hero").put("data","bottle");
        photos.addObject().put("role","detail").put("data","label");
        var design=d.putObject("result").putObject("design").put("heroSlot",1);
        design.putArray("photoRoles").add("mood").add("hero").add("detail");
        design.putArray("productPhotoSlots").add(1).add(2);
        design.putArray("moodPhotoSlots").add(0);
        var refs=AxDetailPhotoRoles.references(d);
        assertEquals(List.of("bottle","label","fruit"),refs.images());
        assertEquals(List.of(1,2,0),refs.slots());
        assertTrue(refs.brief().contains("3:MOOD ONLY"));
        assertFalse(refs.images().contains("ignored"));
        design.put("heroSlot",0);
        assertThrows(ResponseStatusException.class,()->AxDetailPhotoRoles.references(d));
    }
    @Test void v13TechnicalShotPrioritizesDetailAndOmitsMood(){
        var d=JsonMapper.builder().build().createObjectNode();
        var photos=d.putArray("photos");
        photos.addObject().put("role","mood").put("data","fruit");
        photos.addObject().put("role","hero").put("data","bottle");
        photos.addObject().put("role","detail").put("data","label");
        var result=d.putObject("result").put("engineVersion",13);
        var design=result.putObject("design").put("heroSlot",1);
        design.putArray("photoRoles").add("mood").add("hero").add("detail");
        design.putArray("productPhotoSlots").add(1).add(2);
        design.putArray("moodPhotoSlots").add(0);
        assertEquals(List.of(2,1),AxDetailPhotoRoles.references(d,"detail").slots());
        assertEquals(List.of(1,2,0),AxDetailPhotoRoles.references(d,"mood").slots());
    }
}
