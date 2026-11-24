package com.localfunding.instagram;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class InstagramInsights {
    private final JdbcTemplate db; private final InstagramAccess access;private final InstagramMetaClient meta; private final JsonMapper json;
    private final AtomicBoolean running=new AtomicBoolean();
    private final ExecutorService worker=Executors.newSingleThreadExecutor(Thread.ofPlatform().daemon().name("instagram-sync").factory());
    public InstagramInsights(JdbcTemplate db,InstagramAccess access,InstagramMetaClient meta,JsonMapper json) {this.db=db;this.access=access;this.meta=meta;this.json=json;}
    public Map<String,Object> cached(long project,Long user,long accountId) {
        access.owner(project,user); access.account(project,user,accountId);
        var media=db.queryForList("SELECT payload,insights,insights_error,synced_at FROM ax_instagram_media_cache WHERE connection_id=? ORDER BY synced_at DESC LIMIT 50",accountId);
        var items=new ArrayList<Map<String,Object>>();
        for(var row:media) {
            var item=new LinkedHashMap<String,Object>(); item.put("media",json.readTree(String.valueOf(row.get("payload"))));
            item.put("insights",row.get("insights")==null?null:json.readTree(String.valueOf(row.get("insights"))));
            item.put("insightsError",row.get("insights_error"));item.put("syncedAt",row.get("synced_at")); items.add(item);
        }
        return Map.of("items",items,"sync",db.queryForList("SELECT synced_at,error_message,insights FROM ax_instagram_sync_state WHERE connection_id=?",accountId));
    }
    public Map<String,Object> sync(long project,Long user,long accountId) {
        var account=access.account(project,user,accountId);
        if(!running.compareAndSet(false,true)) throw InstagramPublications.fail(org.springframework.http.HttpStatus.CONFLICT,"동기화가 진행 중입니다. 잠시 후 상태를 확인해 주세요.");
        worker.execute(()->{try{syncAccount(account);}finally{running.set(false);}});
        return Map.of("status","QUEUED","message","피드·인사이트 동기화를 접수했습니다.");
    }
    public void syncAccount(InstagramAccess.Account account) {
        db.update("INSERT IGNORE INTO ax_instagram_sync_state(connection_id) VALUES(?)",account.id());
        if(db.update("UPDATE ax_instagram_sync_state SET locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 10 MINUTE WHERE connection_id=? AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(6))",account.id())==0) return;
        try {
            var scopes=access.permissions(account);
            var body=meta.get(account.instagramId()+"/media",account.token(),Map.of("fields","id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count","limit","25"));
            for(var media:body.path("data")) {
                String id=InstagramPublications.externalId(media);
                db.update("INSERT INTO ax_instagram_media_cache(connection_id,media_id,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),synced_at=CURRENT_TIMESTAMP(6)",account.id(),id,json.writeValueAsString(media));
                if(scopes.contains("instagram_manage_insights")) {
                    try {
                        var insights=meta.get(id+"/insights",account.token(),Map.of("metric","reach,saved,total_interactions"));
                        db.update("UPDATE ax_instagram_media_cache SET insights=?,insights_error=NULL WHERE connection_id=? AND media_id=?",json.writeValueAsString(insights),account.id(),id);
                    } catch(ResponseStatusException ex) {db.update("UPDATE ax_instagram_media_cache SET insights_error=? WHERE connection_id=? AND media_id=?",safe(ex),account.id(),id);}
                } else db.update("UPDATE ax_instagram_media_cache SET insights_error='instagram_manage_insights 권한이 필요합니다.' WHERE connection_id=? AND media_id=?",account.id(),id);
            }
            String insights=null,error=null;
            if(scopes.contains("instagram_manage_insights")) {
                try { insights=json.writeValueAsString(meta.get(account.instagramId()+"/insights",account.token(),Map.of("metric","reach","period","day","metric_type","total_value"))); }
                catch(ResponseStatusException ex) {error=safe(ex);}
            } else error="instagram_manage_insights 권한이 필요합니다.";
            db.update("UPDATE ax_instagram_sync_state SET synced_at=CURRENT_TIMESTAMP(6),insights=?,error_message=?,locked_until=NULL WHERE connection_id=?",insights,error,account.id());
        } catch(Exception ex) {
            db.update("UPDATE ax_instagram_sync_state SET error_message=?,locked_until=NULL,synced_at=CURRENT_TIMESTAMP(6) WHERE connection_id=?",safe(ex),account.id());
        }
    }
    static String safe(Exception ex) {return ex instanceof ResponseStatusException e?Objects.toString(e.getReason(),"외부 API 요청에 실패했습니다."):"동기화 중 오류가 발생했습니다.";}
    @Scheduled(fixedDelayString="${instagram.sync-poll-ms:60000}",initialDelayString="${instagram.scheduler-initial-delay-ms:5000}")
    public void poll() {
        if(!access.enabled() || !running.compareAndSet(false,true)) return;
        worker.execute(()->{try {
            var rows=db.queryForList("""
                SELECT c.id,c.ax_project_id,c.user_id FROM ax_instagram_connections c LEFT JOIN ax_instagram_sync_state s ON s.connection_id=c.id
                WHERE c.status='CONNECTED' AND (c.expires_at IS NULL OR c.expires_at>CURRENT_TIMESTAMP(6))
                  AND (s.synced_at IS NULL OR s.synced_at<CURRENT_TIMESTAMP(6)-INTERVAL 15 MINUTE)
                ORDER BY s.synced_at LIMIT 1
                """);
            for(var row:rows) syncAccount(access.account(((Number)row.get("ax_project_id")).longValue(),((Number)row.get("user_id")).longValue(),((Number)row.get("id")).longValue()));
        }catch(Exception ignored){}finally{running.set(false);}});
    }
}
