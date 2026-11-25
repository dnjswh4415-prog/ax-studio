#!/usr/bin/env python3
"""Audit PR30 planning JSON; no network, rendering or image-identity check."""
import json
import sys
from collections import Counter

INTERNAL_TITLES = {
    "대표 광고", "상품의 전체 모습", "브랜드 무드 컷", "특징 강조 컷",
    "선택할 때 확인할 특징", "추가 사용 장면", "마무리 광고"
}

def audit(document):
    errors, warnings = [], []
    if not isinstance(document, dict):
        return {"errors": ["JSON 객체가 필요합니다."], "warnings": [], "visualReviewRequired": True}
    result = document.get("result", document)
    if not isinstance(result, dict) or not isinstance(result.get("sections"), list):
        return {"errors": ["sections 배열이 필요합니다."], "warnings": [], "visualReviewRequired": True}
    sections = result["sections"]
    if not sections:
        errors.append("섹션 기획이 비어 있습니다.")
    bodies, roles, evidence_sets, compositions = [], [], [], []
    for index, section in enumerate(sections, 1):
        if not isinstance(section, dict):
            errors.append(f"섹션 {index}: 객체가 필요합니다.")
            continue
        title = section.get("title", "")
        body = section.get("body", "")
        if not isinstance(title, str) or not isinstance(body, str):
            errors.append(f"섹션 {index}: title과 body는 문자열이어야 합니다.")
            continue
        if title.strip() in INTERNAL_TITLES:
            errors.append(f"섹션 {index}: 내부 제작용 제목을 소비자 문구로 변경하세요: {title}")
        if not title.strip() or not body.strip():
            warnings.append(f"섹션 {index}: 빈 제목 또는 설명을 검토하세요.")
        normalized = "".join(body.split())
        if normalized:
            bodies.append(normalized)
        role = section.get("imageRole")
        if isinstance(role, str) and role and role != "none":
            roles.append(role)
        keys = section.get("evidenceKeys")
        if isinstance(keys, list) and keys and all(isinstance(key, str) for key in keys):
            evidence_sets.append(tuple(sorted(set(keys))))
        if section.get("sourceOnly") is True:
            warnings.append(f"섹션 {index}: 원문 패널을 본문에 추가할 필요가 있는지 확인하세요.")
        visual = section.get("visual", {})
        if isinstance(visual, dict) and isinstance(visual.get("composition"), str):
            compositions.append(visual["composition"])
    if any(count > 1 for count in Counter(bodies).values()):
        errors.append("동일한 본문이 반복됩니다. 통합 또는 삭제하세요.")
    repeated_roles = [role for role, count in Counter(roles).items() if count > 1]
    if repeated_roles:
        errors.append("동일 이미지 역할 재사용: " + ", ".join(repeated_roles))
    if any(count > 1 for count in Counter(evidence_sets).values()):
        warnings.append("같은 사실 조합을 여러 섹션에서 사용합니다. 서로 다른 질문에 답하는지 검토하세요.")
    if len(compositions) >= 3 and len(set(compositions)) == 1:
        warnings.append("배치가 반복됩니다. 내용상 이유가 있는지 실제 렌더링에서 검토하세요.")
    if document.get("engineVersion", result.get("engineVersion")) == 10:
        warnings.append("V10 렌더러가 표지와 본문 배치를 바꿀 수 있습니다. 최종 PNG와 기획을 대조하세요.")
    return {"errors": errors, "warnings": warnings,
            "visualReviewRequired": True,
            "scope": "제목/문구/기획 반복의 구조 검사. 사실 진위와 이미지 동일성, 최종 시각 품질은 별도 검사."}

def main():
    if len(sys.argv) != 2:
        print("사용법: python3 audit_retail_plan.py result.json", file=sys.stderr)
        return 2
    try:
        with open(sys.argv[1], encoding="utf-8") as stream:
            report = audit(json.load(stream))
    except (OSError, ValueError) as error:
        print(json.dumps({"errors": [str(error)], "visualReviewRequired": True}, ensure_ascii=False))
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if report["errors"] else 0

if __name__ == "__main__":
    raise SystemExit(main())

