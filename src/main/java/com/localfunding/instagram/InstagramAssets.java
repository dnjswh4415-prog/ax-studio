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
    private final com.localfunding.ax.service.AxDraftService drafts;
    public InstagramAssets(JdbcTemplate db, InstagramAccess access, Environment env,com.localfunding.ax.service.AxDraftService drafts) { this.db=db;this.access=access;this.env=env;this.drafts=drafts; }
    public int sourceLimit(long project,Long user) {
        access.owner(project,user);
        if(db.queryForObject("SELECT COUNT(*) FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type='DRAFT_SNAPSHOT'",Integer.class,project,user)==0)return 5;
        int count=drafts.load(project,user).path("values").path("snsCount").asInt(5);
        return Set.of(3,5,7).contains(count)?count:5;
    }
    public record Selection(int count,java.util.List<String> imageIds){}
    @org.springframework.transaction.annotation.Transactional
    public Map<String,Object> select(long project,Long user,Selection request) throws IOException {
        access.owner(project,user);
        if(request==null||!Set.of(3,5,7).contains(request.count())||request.imageIds()==null||new HashSet<>(request.imageIds()).size()!=request.imageIds().size())throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"카드 장수와 이미지 순서를 확인해 주세요.");
        db.queryForList("SELECT id FROM ax_projects WHERE id=? FOR UPDATE",project);
        var current=sources(project,user).stream().map(row->String.valueOf(row.get("id"))).toList();
        if(!new HashSet<>(current).equals(new HashSet<>(request.imageIds())))throw InstagramPublications.fail(HttpStatus.CONFLICT,"이미지 목록이 변경됐습니다. 새로고침 후 다시 선택해 주세요.");
        var keep=request.imageIds().stream().limit(request.count()).toList();
        var json=tools.jackson.databind.json.JsonMapper.builder().build();
        var values=json.createObjectNode();
        if(db.queryForObject("SELECT COUNT(*) FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type='DRAFT_SNAPSHOT'",Integer.class,project,user)>0){var stored=drafts.load(project,user).path("values");if(stored.isObject())values=(tools.jackson.databind.node.ObjectNode)stored.deepCopy();}
        values.put("snsCount",request.count()).put("instagramImageCount",keep.size()).put("instagramImageOrder",json.writeValueAsString(keep));
        if(values.hasNonNull("instagramCards")){
            var cards=json.readTree(values.path("instagramCards").asText());
            if(cards.isArray()){for(var card:cards)if(card.isObject()&&!keep.contains(card.path("imageId").asText()))((tools.jackson.databind.node.ObjectNode)card).put("imageId",keep.isEmpty()?"":keep.getFirst());values.put("instagramCards",json.writeValueAsString(cards));}
        }
        drafts.save(project,user,"sns_instagram",values);
        var removed=new ArrayList<Path>();
        for(String id:current)if(!keep.contains(id)){removed.add(sourcePath(project,user,id));db.update("DELETE FROM ax_instagram_assets WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);}
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization(){@Override public void afterCommit(){for(Path path:removed)try{Files.deleteIfExists(path);}catch(IOException ex){org.slf4j.LoggerFactory.getLogger(InstagramAssets.class).warn("Unused Instagram source file cleanup failed");}}});
        var result=new LinkedHashMap<String,Object>();for(String field:java.util.List.of("snsCount","instagramImageCount","instagramImageOrder","instagramCards"))if(values.has(field))result.put(field,field.equals("snsCount")||field.equals("instagramImageCount")?values.path(field).asInt():values.path(field).asText());return result;
    }
    private Path root() throws IOException {
        Path root=Path.of(env.getProperty("instagram.storage-dir","instagram-private")).toAbsolutePath().normalize();
        Files.createDirectories(root); return root;
    }
    public Map<String,Object> upload(long project, Long user, MultipartFile file) throws IOException {
        return upload(project,user,file,false);
    }
    public Map<String,Object> upload(long project,Long user,MultipartFile file,boolean sourceImage) throws IOException {
        return upload(project,user,file,sourceImage,null);
    }
    @org.springframework.transaction.annotation.Transactional
    public Map<String,Object> upload(long project,Long user,MultipartFile file,boolean sourceImage,String replace) throws IOException {
        return upload(project,user,file,sourceImage,replace,false);
    }
    @org.springframework.transaction.annotation.Transactional
    public Map<String,Object> uploadCardImage(long project,Long user,MultipartFile file) throws IOException {
        return upload(project,user,file,true,null,true);
    }
    private Map<String,Object> upload(long project,Long user,MultipartFile file,boolean sourceImage,String replace,boolean cardImage) throws IOException {
        access.owner(project,user);
        if(sourceImage){db.queryForList("SELECT id FROM ax_projects WHERE id=? FOR UPDATE",project);if(replace!=null)sourcePath(project,user,replace);}
        int limit=sourceImage?sourceLimit(project,user):7;
        if(sourceImage&&!cardImage&&replace==null&&db.queryForObject("SELECT COUNT(*) FROM ax_instagram_assets WHERE ax_project_id=? AND user_id=? AND storage_name LIKE 'source-%'",Integer.class,project,user)>=limit)
            throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"선택한 카드 장수에 따라 이미지는 최대 "+limit+"장까지 저장할 수 있습니다.");
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_assets WHERE ax_project_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 DAY",Integer.class,project)>=100)
            throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"프로젝트별 하루 이미지 저장 한도(100개)에 도달했습니다.");
        if("video/mp4".equals(file.getContentType()))throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"JPG·PNG 이미지 업로드만 지원합니다.");
        if(file.isEmpty() || file.getSize()>15*1024*1024 || !Set.of("image/png","image/jpeg").contains(Objects.toString(file.getContentType(),"")))
            throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"JPG·PNG 이미지를 15MB 이하로 올려 주세요.");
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
                if(width<1||height<1||(long)width*height>20_000_000L||!sourceImage&&(width<320||width>1440||(double)width/height<.8||(double)width/height>1.91))
                    throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"게시 이미지는 너비 320~1440px, 비율 4:5~1.91:1로 준비해 주세요.");
                source=reader.read(0);
            } finally { reader.dispose(); }
        } catch(org.springframework.web.server.ResponseStatusException ex) { throw ex; }
        catch(Exception ex) { throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST,"손상되었거나 지원하지 않는 이미지입니다."); }
        var rgb=new BufferedImage(source.getWidth(),source.getHeight(),BufferedImage.TYPE_INT_RGB);
        var graphics=rgb.createGraphics(); graphics.setColor(Color.WHITE);graphics.fillRect(0,0,rgb.getWidth(),rgb.getHeight());
        graphics.drawImage(source,0,0,null);graphics.dispose();source.flush();
        String id=UUID.randomUUID().toString(),name=(cardImage?"card-source-":sourceImage?"source-":"")+id+(sourceImage&&png?".png":".jpg"); Path target=root().resolve(name);
        try {
            if(sourceImage)Files.write(target,bytes);else if(!ImageIO.write(rgb,"jpg",target.toFile()) || Files.size(target)>8*1024*1024) throw new IOException("JPEG too large");
            db.update("INSERT INTO ax_instagram_assets(id,ax_project_id,user_id,storage_name,width,height) VALUES(?,?,?,?,?,?)",
                    id,project,user,name,rgb.getWidth(),rgb.getHeight());
        } catch(Exception ex) { Files.deleteIfExists(target); throw ex; }
        finally { rgb.flush(); }
        if(sourceImage&&replace!=null)removeSource(project,user,replace);
        return Map.of("id",id,"width",rgb.getWidth(),"height",rgb.getHeight(),"mimeType",sourceImage&&png?"image/png":"image/jpeg");
    }
    public void requireOwned(long project, Long user, String id) {
        if(id==null || !id.matches("[a-f0-9-]{36}") || db.queryForList("SELECT id FROM ax_instagram_assets WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user).isEmpty())
            throw InstagramMetaClient.failure(HttpStatus.NOT_FOUND,"프로젝트 이미지를 찾을 수 없습니다.");
    }
    public Map<String,Object> saveGenerated(long project,Long user,byte[] bytes) throws IOException {
        return saveGenerated(project,user,bytes,InstagramImageSize.PORTRAIT);
    }
    public Map<String,Object> saveGenerated(long project,Long user,byte[] bytes,InstagramImageSize size) throws IOException {
        access.owner(project,user);
        if(bytes.length>18_000_000)throw new IOException("Generated image exceeds budget");
        BufferedImage input;
        try(var stream=ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))){
            var readers=ImageIO.getImageReaders(stream);if(!readers.hasNext())throw new IOException("Unreadable generated image");
            var reader=readers.next();try{reader.setInput(stream,true,true);int width=reader.getWidth(0),height=reader.getHeight(0);
                if(width<1||height<1||(long)width*height>20_000_000L)throw new IOException("Generated raster exceeds pixel budget");input=reader.read(0);
            }finally{reader.dispose();}
        }
        if(input==null)throw new IOException("Invalid generated image");
        // Center crop the provider's supported output without stretching. Prompts reserve a 65% product safe area.
        var output=new BufferedImage(size.width,size.height,BufferedImage.TYPE_INT_RGB);var g=output.createGraphics();
        g.setColor(input.getColorModel().hasAlpha()?Color.WHITE:new Color(input.getRGB(0,0)));g.fillRect(0,0,size.width,size.height);
        double scale=Math.max((double)size.width/input.getWidth(),(double)size.height/input.getHeight());
        int width=(int)Math.round(input.getWidth()*scale),height=(int)Math.round(input.getHeight()*scale);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(input,(size.width-width)/2,(size.height-height)/2,width,height,null);g.dispose();input.flush();
        String id=UUID.randomUUID().toString();Path target=root().resolve(id+".jpg");
        try{if(!ImageIO.write(output,"jpeg",target.toFile())||Files.size(target)>8*1024*1024)throw new IOException("Generated JPEG cannot be stored");
            var stored=ImageIO.read(target.toFile());try{if(stored==null||stored.getWidth()!=size.width||stored.getHeight()!=size.height)throw new IOException("Stored image size differs from requested output");}finally{if(stored!=null)stored.flush();}
            db.update("INSERT INTO ax_instagram_assets(id,ax_project_id,user_id,storage_name,width,height) VALUES(?,?,?,?,?,?)",id,project,user,id+".jpg",size.width,size.height);
        }catch(Exception ex){Files.deleteIfExists(target);throw ex;}finally{output.flush();}
        return Map.of("id",id,"width",size.width,"height",size.height);
    }
    public void requireGeneratedSize(long project,Long user,String id,InstagramImageSize size) throws IOException {
        try(var stream=ImageIO.createImageInputStream(generatedPath(project,user,id).toFile())){
            var readers=ImageIO.getImageReaders(stream);if(!readers.hasNext())throw new IOException("Unreadable stored image");
            var reader=readers.next();try{reader.setInput(stream,true,true);if(reader.getWidth(0)!=size.width||reader.getHeight(0)!=size.height)
                throw InstagramPublications.fail(HttpStatus.CONFLICT,"저장된 이미지 규격이 선택한 규격과 다릅니다. 새 구성안을 만들어 주세요.");}finally{reader.dispose();}
        }
    }
    public Path generatedPath(long project,Long user,String id) throws IOException {
        access.owner(project,user);requirePublishable(project,user,id);
        Path path=root().resolve(id+".jpg");
        if(!Files.isRegularFile(path))throw InstagramPublications.fail(HttpStatus.NOT_FOUND,"생성된 이미지 파일이 없습니다. 해당 카드만 다시 생성해 주세요.");
        return path;
    }
    public java.util.List<Map<String,Object>> sources(long project,Long user) {
        access.owner(project,user);
        return db.queryForList("SELECT id,width,height FROM ax_instagram_assets WHERE ax_project_id=? AND user_id=? AND storage_name LIKE 'source-%' ORDER BY created_at,id",project,user);
    }
    public Path sourcePath(long project,Long user,String id) throws IOException {
        access.owner(project,user);requireOwned(project,user,id);
        String stored=db.queryForObject("SELECT storage_name FROM ax_instagram_assets WHERE id=?",String.class,id);
        if(!Set.of("source-"+id+".jpg","source-"+id+".png","card-source-"+id+".jpg","card-source-"+id+".png").contains(stored))throw InstagramPublications.fail(HttpStatus.NOT_FOUND,"원본 이미지를 찾을 수 없습니다.");
        return root().resolve(stored);
    }
    public void removeSource(long project,Long user,String id) throws IOException {
        Path path=sourcePath(project,user,id);
        db.update("DELETE FROM ax_instagram_assets WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        Files.deleteIfExists(path);
    }
    public boolean isVideo(String id) {
        var rows=db.queryForList("SELECT storage_name FROM ax_instagram_assets WHERE id=?",String.class,id);
        return !rows.isEmpty()&&rows.getFirst().endsWith(".mp4");
    }
    public void requirePublishable(long project,Long user,String id) {
        requireOwned(project,user,id);
        String stored=db.queryForObject("SELECT storage_name FROM ax_instagram_assets WHERE id=?",String.class,id);
        if(!(id+".jpg").equals(stored))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"원본 사진은 카드 이미지로 완성한 뒤 게시해 주세요.");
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
