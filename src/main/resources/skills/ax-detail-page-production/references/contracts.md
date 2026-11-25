# 입출력 계약

이 계약은 서버 연결용 제안이다. 현재 사이트에 이미 구현된 API나 DB 필드라고 가정하지 마라.

## 입력

프로젝트 ID, 현재 확정 상품 버전과 사실 목록, 확정 브랜드, 이미지와 원본 관계, 직접 선택한 참고자료, 디자인 규칙, 기획 버전과 승인 버전, 요청 종류와 대상 섹션을 전달하라.

availableFactIds와 availableAssetIds는 서버가 원본에서 산출하라. 모델이 임의로 선언한 목록을 원본으로 신뢰하지 마라. 아래 예시는 실제 상품 정보가 아니다.

## 출력 예시

```json
{
  "projectId": "example-project",
  "productVersion": "example-product-v1",
  "planVersion": 1,
  "approvedPlanVersion": null,
  "operation": "plan",
  "availableFactIds": ["product-name"],
  "availableAssetIds": ["real-photo-1"],
  "missingInputs": [],
  "blockers": [],
  "sections": [
    {
      "id": "hero",
      "purpose": "상품 정체 소개",
      "headline": "확정 상품명",
      "body": "사용자 확인이 필요한 소개 문구 제안",
      "factIds": ["product-name"],
      "realAssetIds": ["real-photo-1"],
      "supportImageBrief": null,
      "template": "hero-photo-with-separate-copy",
      "layout": {"imageFit": "contain", "textPlacement": "below"},
      "textAsSeparateLayer": true
    }
  ],
  "qa": {
    "facts": "not_checked",
    "productIdentity": "not_checked",
    "mobile": "not_checked",
    "export": "not_checked"
  }
}
```

operation은 plan, render, revise 중 하나다. 기획 변경 요청은 plan으로 처리하라. render와 revise는 승인 버전이 현재 기획 버전과 같고 blockers가 없을 때만 접수하라. missingInputs에는 기획에 유용한 모든 누락을 기록하되 제작을 막아야 할 필수 누락은 blockers에도 구체적으로 적어라.

승인된 기획의 오탈자나 간격 조정은 해당 버전을 유지한 revise로 처리할 수 있다. 이때 blockers는 그 수정 작업을 실행할 수 없는 사유이며, 판매처 미확정처럼 경미한 미리보기 수정 자체를 막지 않는 미해결 항목은 missingInputs로 유지하라. 수정이 가능하더라도 최종 판매 준비 검수는 별도로 수행하라. 판매처나 상품 유형에 따라 필요한 표시 정보는 판매자가 확인한 목록으로 관리하고 임의의 고정 법정 필수값 목록을 생성하지 마라.

factIds는 확인된 사실을, realAssetIds는 실제 상품 사진을 참조하라. 보조 생성 이미지는 별도 계획하라. 실제 결과에는 원본, 파일 위치와 생성 여부를 연결하라.

qa는 not_checked, pass, fail로 구분하고 실제 검사 후에만 바꾸어라. 계약 검사를 통과했다고 문구 사실성, 사진 동일성과 판매 품질이 입증된 것은 아니다.

scripts/validate_plan.py는 외부 패키지 없이 실행할 수 있다.

```bash
python3 scripts/validate_plan.py plan.json
```

이 스크립트는 제공한 원본 ID 목록을 신뢰하는 로컬 검사다. 사이트에서 사용하려면 서버의 실제 DB와 자산 목록으로 대조하라. 공개 렌더링 시 텍스트 HTML 이스케이프, 파일 접근 제어와 허용 URL 검사도 실제 렌더러에서 처리하라.
