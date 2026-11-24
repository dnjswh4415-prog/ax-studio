package com.localfunding.instagram;

import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

@Service
public class InstagramAssets {
    private final JdbcTemplate db; private final InstagramAccess access; private final Environment env;
    public InstagramAssets(JdbcTemplate db, InstagramAccess access, Environment env) { this.db=db;this.access=access;this.env=env; }
    private Path root() throws IOException {
        Path root=Path.of(env.getProperty("instagram.storage-dir","instagram-private")).toAbsolutePath().normalize();
        Files.createDirectories(root); return root;
    }
    public Map<String,Object> upload(long project, Long user, MultipartFile file) throws IOException {
        access.owner(project,user);
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_assets WHERE ax_project_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 DAY",Integer.class,project)>=100)
            throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"프로젝트별 하루 이미지 저장 한도(100개)에 도달했습니다.");
        if(file.isEmpty() || file.getSize()>10*1024*1024 || !Set.of("image/png","image/jpeg").contains(Objects.toString(file.getContentType(),"")))
            throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"JPG·PNG 이미지를 10MB 이하로 올려 주세요.");
        byte[] bytes=file.getBytes();
        boolean png=bytes.length>8 && bytes[0]==(byte)137 && bytes[1]==80 && bytes[2]==78 && bytes[3]==71;
        boolean jpg=bytes.length>3 && bytes[0]==(byte)255 && bytes[1]==(byte)216 && bytes[2]==(byte)255;
        if(!(png && "image/png".equals(file.getContentType()) || jpg && "image/jpeg".equals(file.getContentType())))
            throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"이미지 MIME과 실제 형식이 일치하지 않습니다.");
        BufferedImage source;
        try(var input=ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers=ImageIO.getImageReaders(input);
            if(!readers.hasNext()) throw new IOException("unreadable image");
            var reader=readers.next();
            try {
                reader.setInput(input); int width=reader.getWidth(0),height=reader.getHeight(0);
                if(width<1 || height<1 || width>10000 || height>10000 || (long)width*height>40_000_000L)
                    throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"이미지의 해상도가 너무 큽니다. 4천만 화소 이하로 준비해 주세요.");
                source=reader.read(0);
            } finally { reader.dispose(); }
        } catch(org.springframework.web.server.ResponseStatusException ex) { throw ex; }
        catch(Exception ex) { throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"손상되었거나 지원하지 않는 이미지입니다."); }
        var rgb=new BufferedImage(source.getWidth(),source.getHeight(),BufferedImage.TYPE_INT_RGB);
        var graphics=rgb.createGraphics(); graphics.setColor(Color.WHITE);graphics.fillRect(0,0,rgb.getWidth(),rgb.getHeight());
        graphics.drawImage(source,0,0,null);graphics.dispose();source.flush();
        String id=UUID.randomUUID().toString(),name=id+".jpg"; Path target=root().resolve(name);
        try {
            if(!ImageIO.write(rgb,"jpg",target.toFile()) || Files.size(target)>10*1024*1024) throw new IOException("JPEG too large");
            db.update("INSERT INTO ax_instagram_assets(id,ax_project_id,user_id,storage_name,width,height) VALUES(?,?,?,?,?,?)",
                    id,project,user,name,rgb.getWidth(),rgb.getHeight());
        } catch(Exception ex) { Files.deleteIfExists(target); throw ex; }
        finally { rgb.flush(); }
        return Map.of("id",id,"width",rgb.getWidth(),"height",rgb.getHeight(),"mimeType","image/jpeg");
    }
    public void requireOwned(long project, Long user, String id) {
        if(id==null || !id.matches("[a-f0-9-]{36}") || db.queryForList("SELECT id FROM ax_instagram_assets WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user).isEmpty())
            throw InstagramMetaClient.failure(HttpStatus.NOT_FOUND,"프로젝트 이미지를 찾을 수 없습니다.");
    }
    public Path ownedPath(long project,Long user,String id) throws IOException {
        access.owner(project,user);requireOwned(project,user,id);
        return root().resolve(db.queryForObject("SELECT storage_name FROM ax_instagram_assets WHERE id=?",String.class,id));
    }
    public void delete(long project,Long user,String id) throws IOException {
        Path path=ownedPath(project,user,id);
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_publications WHERE ax_project_id=? AND JSON_CONTAINS(asset_ids,JSON_QUOTE(?))",Integer.class,project,id)>0)
            throw InstagramPublications.fail(HttpStatus.CONFLICT,"게시 작업에 포함된 이미지는 삭제할 수 없습니다.");
        db.update("DELETE FROM ax_instagram_assets WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        Files.deleteIfExists(path);
    }
    public void requirePublishable(long project,Long user,String id) {
        requireOwned(project,user,id);
        var row=db.queryForList("SELECT storage_name,width,height FROM ax_instagram_assets WHERE id=?",id).getFirst();
        int width=((Number)row.get("width")).intValue(),height=((Number)row.get("height")).intValue();
        try {
            if(!String.valueOf(row.get("storage_name")).endsWith(".jpg")||width<320||width>1440||(double)width/height<.8||(double)width/height>1.91||Files.size(root().resolve(String.valueOf(row.get("storage_name"))))>8*1024*1024)
                throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"최종 카드를 JPG 8MB 이하, 너비 320~1440px, 비율 4:5~1.91:1로 렌더링해 주세요.");
        }catch(IOException ex){throw InstagramPublications.fail(HttpStatus.NOT_FOUND,"게시 이미지를 찾을 수 없습니다.");}
    }
    public String publicUrl(String id) {
        String origin=env.getProperty("instagram.media-public-origin","");
        if(origin.isBlank()) {
            URI redirect=URI.create(env.getProperty("instagram.redirect-uri",""));
            origin=redirect.getScheme()+"://"+redirect.getRawAuthority();
        }
        URI uri=URI.create(origin);
        if(!"https".equals(uri.getScheme()) || uri.getHost()==null || uri.getUserInfo()!=null || uri.getQuery()!=null || uri.getFragment()!=null
                || !(uri.getPath().isEmpty() || uri.getPath().equals("/")))
            throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE,"게시 이미지를 제공할 HTTPS 공개 origin을 설정해 주세요.");
        long expires=Instant.now().plusSeconds(3600).getEpochSecond();
        return origin.replaceAll("/$","")+"/api/instagram/media/"+id+"?expires="+expires+"&signature="+sign(id,expires);
    }
    private String sign(String id,long expires) {
        try {
            var mac=Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(Base64.getDecoder().decode(env.getProperty("instagram.token-encryption-key","")),"HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((id+":"+expires).getBytes(StandardCharsets.UTF_8)));
        } catch(Exception ex) { throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE,"이미지 서명 키를 확인해 주세요."); }
    }
    public byte[] readSigned(String id,long expires,String signature) throws IOException {
        return Files.readAllBytes(signedPath(id,expires,signature));
    }
    public Path signedPath(String id,long expires,String signature) throws IOException {
        if(!id.matches("[a-f0-9-]{36}") || expires<Instant.now().getEpochSecond() || expires>Instant.now().plusSeconds(3700).getEpochSecond()
                || signature==null || !MessageDigest.isEqual(sign(id,expires).getBytes(StandardCharsets.UTF_8),signature.getBytes(StandardCharsets.UTF_8)))
            throw InstagramMetaClient.failure(HttpStatus.FORBIDDEN,"이미지 주소가 만료되었거나 서명이 올바르지 않습니다.");
        var rows=db.queryForList("SELECT storage_name FROM ax_instagram_assets WHERE id=?",String.class,id);
        if(rows.isEmpty()) throw InstagramMetaClient.failure(HttpStatus.NOT_FOUND,"이미지를 찾을 수 없습니다.");
        return root().resolve(rows.getFirst());
    }
}
