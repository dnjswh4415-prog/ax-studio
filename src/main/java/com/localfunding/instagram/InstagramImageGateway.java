package com.localfunding.instagram;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

/** Reuses the detail-page gateway wire format, without its photography-only prompt restrictions. */
@Service
public class InstagramImageGateway {
    private final JsonMapper json;private final String key,model;private final URI endpoint;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    public InstagramImageGateway(JsonMapper json,@Value("${school-ai.api-key:}") String key,
        @Value("${school-ai.image-model:gpt-image-2.5-sunburst}") String model,
        @Value("${school-ai.image-url:https://api.baze.co/v1/gateway/images/generate/}") URI endpoint){this.json=json;this.key=key.strip();this.model=model.strip();this.endpoint=endpoint;}
    public String render(String prompt,List<String> refs,String aspect){
        if(key.isBlank())throw InstagramPublications.fail(HttpStatus.SERVICE_UNAVAILABLE,"Instagram 이미지 API 키가 설정되지 않았습니다.");
        if(!"gpt-image-2.5-sunburst".equals(model))throw InstagramPublications.fail(HttpStatus.SERVICE_UNAVAILABLE,"Instagram 이미지 모델은 gpt-image-2.5-sunburst로 설정해 주세요.");
        if(prompt==null||prompt.isBlank()||prompt.length()>2000||refs==null||refs.isEmpty()||refs.size()>5||refs.stream().anyMatch(ref->ref==null||ref.length()>1_000_000||!ref.matches("^data:image/jpeg;base64,[A-Za-z0-9+/=]+$"))||!Set.of("1:1","4:5","1080:566","9:16","3:4").contains(Objects.toString(aspect,"")))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"이미지 기획안과 실제 제품 참조 사진을 확인해 주세요.");
        // GPT Image uses size, unlike Gemini's image_size=2K. Normalize the final pixels after generation.
        String providerSize=switch(aspect){case "1:1"->InstagramImageSize.SQUARE.providerSize;case "1080:566"->InstagramImageSize.LANDSCAPE.providerSize;default->InstagramImageSize.PORTRAIT.providerSize;};
        var body=Map.of("model",model,"prompt",prompt,"input_images",refs,"number_of_images",1,"size",providerSize);
        try{
            var request=HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(85)).header("Authorization","Bearer "+key).header("Content-Type","application/json").header("User-Agent","AX-Studio/2.0").POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body),StandardCharsets.UTF_8)).build();
            var response=http.send(request,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if(response.statusCode()==401)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"Instagram 이미지 API 인증이 거절됐습니다(HTTP 401). 이미지 API 주소와 해당 서비스의 키를 확인해 주세요. 기존 결과는 유지됩니다.");
            if(response.statusCode()!=200)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"Instagram 이미지 요청 실패 (HTTP "+response.statusCode()+"). 기존 원본과 완성된 카드는 유지됩니다.");
            String inline=json.readTree(response.body()).path("data").path(0).path("url").asText();
            if(inline.length()>25_000_000||!inline.matches("^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$"))throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"이미지 생성 결과에 읽을 수 있는 인라인 이미지가 없습니다. 해당 카드만 다시 요청해 주세요.");
            return inline;
        }catch(ResponseStatusException ex){throw ex;}catch(HttpTimeoutException ex){throw InstagramPublications.fail(HttpStatus.GATEWAY_TIMEOUT,"Instagram 이미지 응답 시간이 초과됐습니다. 완성된 카드는 유지됩니다.");}
        catch(InterruptedException ex){Thread.currentThread().interrupt();throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"이미지 생성 요청이 중단되었습니다.");}
        catch(Exception ex){throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"Instagram 이미지 결과를 읽지 못했습니다. 기존 결과는 유지됩니다.");}
    }
}
