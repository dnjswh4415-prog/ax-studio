package com.localfunding.instagram;

import com.localfunding.ax.service.AxYoutubeAuthService;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class InstagramAccess {
    private final JdbcTemplate db;
    private final AxYoutubeAuthService projects;
    private final InstagramTokenCipher cipher;
    private final InstagramMetaClient meta;
    private final Environment env;
    public record Account(long id, long project, long user, String instagramId, String username, String token) {}
    public InstagramAccess(JdbcTemplate db, AxYoutubeAuthService projects, InstagramTokenCipher cipher,
                           InstagramMetaClient meta, Environment env) {
        this.db=db; this.projects=projects; this.cipher=cipher; this.meta=meta; this.env=env;
    }
    public void owner(long project, Long user) { projects.requireOwner(project,user); }
    public Account account(long project, Long user, long id) {
        owner(project,user);
        var rows=db.queryForList("SELECT * FROM ax_instagram_connections WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        if(rows.isEmpty()) throw InstagramMetaClient.failure(HttpStatus.NOT_FOUND,"연결된 Instagram 계정을 찾을 수 없습니다.");
        var row=rows.getFirst();
        if(!"CONNECTED".equals(row.get("status")) || row.get("access_token_encrypted")==null
                || row.get("expires_at")!=null && !InstagramTime.instant(row.get("expires_at")).isAfter(Instant.now()))
            throw InstagramMetaClient.failure(HttpStatus.UNAUTHORIZED,"Instagram 계정을 다시 연결해 주세요.");
        String ig=String.valueOf(row.get("instagram_id"));
        return new Account(id,project,user,ig,String.valueOf(row.get("username")),
                cipher.decrypt(String.valueOf(row.get("access_token_encrypted")),user+":"+project+":"+ig));
    }
    public Set<String> permissions(Account account) {
        tools.jackson.databind.JsonNode info;
        try {info=meta.inspect(env.getProperty("instagram.meta-app-id",""),env.getProperty("instagram.meta-app-secret",""),account.token());}
        catch(org.springframework.web.server.ResponseStatusException ex) {
            if(ex.getStatusCode().value()==401)db.update("UPDATE ax_instagram_connections SET status='EXPIRED',can_publish=FALSE WHERE id=?",account.id());
            throw ex;
        }
        if(!info.path("is_valid").asBoolean() || !env.getProperty("instagram.meta-app-id", "").equals(info.path("app_id").asText()))
            {db.update("UPDATE ax_instagram_connections SET status='EXPIRED',can_publish=FALSE WHERE id=?",account.id());
             throw InstagramMetaClient.failure(HttpStatus.UNAUTHORIZED,"Instagram 인증이 유효하지 않습니다. 다시 연결해 주세요.");}
        Set<String> scopes=new HashSet<>(); info.path("scopes").forEach(scope->scopes.add(scope.asText())); return scopes;
    }
    public void require(Account account, String permission) {
        if(!permissions(account).contains(permission)) throw InstagramMetaClient.failure(HttpStatus.FORBIDDEN,"필요한 권한을 승인한 뒤 다시 연결해 주세요: "+permission);
    }
    public boolean enabled() { return env.getProperty("instagram.automation-enabled",Boolean.class,false); }
    public void requireEnabled() {
        if(!enabled()) throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE,"실제 게시·자동 응답이 서버 설정에서 꺼져 있습니다. INSTAGRAM_AUTOMATION_ENABLED 설정을 확인해 주세요.");
    }
    public Map<String,Object> capabilities(long project, Long user, long id) {
        var account=account(project,user,id); var scopes=permissions(account);
        return Map.of("accountId",id,"username",account.username(),"permissions",scopes,"serverEnabled",enabled(),
                "publish",scopes.contains("instagram_content_publish"),"comments",scopes.contains("instagram_manage_comments"),
                "messages",scopes.contains("instagram_manage_messages"),"insights",scopes.contains("instagram_manage_insights"),
                "userTags",false,"collaborators",false);
    }
}
