package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class AxVideoProductionTest {
    @Test void allPhotosReceiveAClipWithoutIncreasingDuration() {
        assertEquals(java.util.List.of(3,3,3,3,3),AxVideoProductionService.clipDurations(15,5));
        assertEquals(java.util.List.of(6,6,6,6,6),AxVideoProductionService.clipDurations(30,5));
        assertEquals(java.util.List.of(8,8,7,7),AxVideoProductionService.clipDurations(30,4));
        assertEquals(12,AxVideoProductionService.clipDurations(180,5).size());
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipDurations(30,6));
    }
    @Test void validDurations() {
        for(int seconds=15;seconds<=180;seconds+=15)
            assertEquals(seconds/15,AxVideoProductionService.clipCount(seconds));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(0));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(181));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(31));
    }
}
