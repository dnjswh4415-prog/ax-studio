package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class AxDetailVideoServiceTest {
    @Test void requiresApprovalAndRequestsExactlyFiveSeconds(){
        var detail=mock(AxDetailPageService.class);
        var omni=mock(AxOmniVideoService.class);
        var jdbc=mock(JdbcTemplate.class);
        var service=new AxDetailVideoService(detail,omni,jdbc,mock(AxVideoFfmpegService.class));
        var draft=JsonMapper.builder().build().createObjectNode().put("planApproved",true).put("approvalId","approved");
        String photo="data:image/jpeg;base64,AAAA";
        draft.putArray("photos").addObject().put("data",photo);
        when(detail.draft(1L,2L)).thenReturn(Map.of("content",draft));
        assertThrows(ResponseStatusException.class,()->service.start(1L,2L,"wrong"));
        verifyNoInteractions(omni);
        when(omni.config(1L,2L)).thenReturn(Map.of("enabled",true,"model","google/gemini-omni-flash/v1.2"));
        when(omni.startEncoded(eq(1L),eq(2L),eq(photo),anyString(),eq("16:9"),eq(5))).thenReturn(Map.of("id",3L,"durationSeconds",5));
        assertEquals(5,service.start(1L,2L,"approved").get("durationSeconds"));
        verify(omni).startEncoded(eq(1L),eq(2L),eq(photo),anyString(),eq("16:9"),eq(5));
        verify(jdbc).update(contains("INSERT INTO ax_detail_video_jobs"),eq(3L),eq("approved"));
    }
}
