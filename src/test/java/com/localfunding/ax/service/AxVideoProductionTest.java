package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class AxVideoProductionTest {
    @Test void validDurations() {
        for(int seconds=15;seconds<=180;seconds+=15)
            assertEquals(seconds/15,AxVideoProductionService.clipCount(seconds));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(0));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(181));
        assertThrows(ResponseStatusException.class,()->AxVideoProductionService.clipCount(31));
    }
}
