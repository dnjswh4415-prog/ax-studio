#!/usr/bin/env python3
"""Local contract check only; not visual QA or proof of product facts."""
import json
import sys


def validate(plan):
    errors = []
    if not isinstance(plan, dict):
        return ["JSON 객체가 필요합니다."]
    keys = ("projectId", "productVersion", "planVersion", "operation", "sections",
            "availableFactIds", "availableAssetIds", "blockers", "missingInputs", "qa")
    errors.extend("필수 필드 누락: " + key for key in keys if key not in plan)
    if errors:
        return errors
    if not plan["projectId"] or not plan["productVersion"]:
        errors.append("프로젝트와 상품 버전이 필요합니다.")
    version = plan["planVersion"]
    if type(version) is not int or version < 1:
        errors.append("planVersion은 1 이상의 정수여야 합니다.")
    if plan["operation"] not in ("plan", "render", "revise"):
        errors.append("지원하지 않는 operation입니다.")
    for key in ("availableFactIds", "availableAssetIds", "blockers", "missingInputs"):
        if not isinstance(plan[key], list) or not all(isinstance(x, str) for x in plan[key]):
            errors.append(key + "는 문자열 배열이어야 합니다.")
    if errors:
        return errors
    if plan["operation"] in ("render", "revise"):
        if type(plan.get("approvedPlanVersion")) is not int or plan.get("approvedPlanVersion") != version:
            errors.append("현재 기획 버전의 승인이 필요합니다.")
        if plan["blockers"]:
            errors.append("제작 차단 사유를 먼저 해결해야 합니다.")
    if not isinstance(plan["sections"], list) or not plan["sections"]:
        return errors + ["한 개 이상의 섹션이 필요합니다."]
    seen = set()
    for i, section in enumerate(plan["sections"], 1):
        prefix = "섹션 " + str(i) + ": "
        if not isinstance(section, dict):
            errors.append(prefix + "객체가 필요합니다.")
            continue
        for key in ("id", "purpose", "headline", "template"):
            if not isinstance(section.get(key), str) or not section[key].strip():
                errors.append(prefix + key + " 문자열이 필요합니다.")
        sid = section.get("id")
        if isinstance(sid, str):
            if sid in seen:
                errors.append(prefix + "중복 ID " + sid)
            seen.add(sid)
        if section.get("textAsSeparateLayer") is not True:
            errors.append(prefix + "별도 텍스트 레이어가 필요합니다.")
        for key, allowed in (("factIds", plan["availableFactIds"]), ("realAssetIds", plan["availableAssetIds"])):
            refs = section.get(key)
            if not isinstance(refs, list) or not all(isinstance(x, str) for x in refs):
                errors.append(prefix + key + " 문자열 배열이 필요합니다.")
            else:
                errors.extend(prefix + "원본에 없는 참조 " + ref for ref in refs if ref not in allowed)
        if not isinstance(section.get("layout"), dict):
            errors.append(prefix + "layout 객체가 필요합니다.")
    qa = plan["qa"]
    if not isinstance(qa, dict):
        errors.append("qa 객체가 필요합니다.")
    else:
        for key in ("facts", "productIdentity", "mobile", "export"):
            if qa.get(key) not in ("not_checked", "pass", "fail"):
                errors.append("qa." + key + " 검수 상태가 필요합니다.")
    return errors


def main():
    if len(sys.argv) != 2:
        print("사용법: python3 validate_plan.py plan.json", file=sys.stderr)
        return 2
    try:
        with open(sys.argv[1], encoding="utf-8") as stream:
            errors = validate(json.load(stream))
    except (OSError, ValueError) as error:
        print(json.dumps({"valid": False, "errors": [str(error)]}, ensure_ascii=False))
        return 2
    print(json.dumps({"valid": not errors, "errors": errors,
                      "scope": "기획 구조, 참조와 승인 검사. 시각 품질과 사실 진위 검증 제외."},
                     ensure_ascii=False, indent=2))
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
