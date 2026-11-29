import type { DetailDraft, DetailCopy, CampaignRole } from '../../detailPageApi';
import { plannedRoles, campaignLabels, photoRoleLabels, photoRole } from './detailOptions';
type Props={result:DetailCopy;productPhotos:DetailDraft['photos'];selectedRoles:CampaignRole[]|null;busy:boolean;approved:boolean;onToggle:(role:CampaignRole,checked:boolean)=>void;approvePlan:()=>Promise<void>};
export default function DetailPlanApproval({result,productPhotos,selectedRoles,busy,approved,onToggle,approvePlan}:Props){
 return (<div className="ax-detail-plan">
              <h2>AI 기획안 · 본문 {result.sections.length}개</h2>
              {result.design?.production&&<div className="ax-detail-note" role="status"><strong>{result.design.production.length==='extended'?'확장형':'기본형'} 제작 계획</strong>
                <p>본문 {result.design.production.bodyActual}개 / 목표 {result.design.production.bodyTarget}~{result.design.production.bodyMax}개 · 사진이 있는 지면 {result.design.production.visualActual}개 / 목표 {result.design.production.visualTarget}개</p>
                <p>원본 사진 지면 {result.design.production.originalSections}개 · 선택 가능한 AI 이미지 {result.design.production.generatedRoles.length}장. 최종 제작 수는 아래에서 선택해요.</p>
                {result.design.production.generatedTarget!==undefined&&<p>순수 AI 광고 컷 계획 {result.design.production.generatedActual}장 / 목표 {result.design.production.generatedTarget}장 · 원본 사진은 별도예요. 검수 미통과 컷은 제작 실행당 최대 2회(컷당 1회) 자동 재제작하며 추가 크레딧을 사용해요.</p>}
                {(result.design.production.informationShortfall||result.design.production.visualShortfall||result.design.production.generatedShortfall)&&<p>현재 확인된 정보로는 목표에 못 미쳐요. 더 풍부한 구성을 원하면 실제 상품 설명과 사진을 보완해 다시 기획해 주세요.</p>}
              </div>}
              {result.design?.skillVersion&&<p>AX 상세페이지 Skill {result.design.skillVersion} · 실제 상품 사진 우선 · 승인한 기획으로 제작</p>}
              {result.design?.visualPlan&&<div className="ax-detail-note"><strong>시각 중심 구성</strong><p>중복 설명 {result.design.visualPlan.removed}개 통합 · 실제 상품 정보는 하단 정보표 및 관련 지면에 표시해요.</p></div>}
              {result.design?.coverage&&!result.design.production&&<div className="ax-detail-note" role="status"><strong>기획 충실도 · 본문 {result.design.coverage.actual}개 / 목표 {result.design.coverage.target}{result.design.coverage.max?'~'+result.design.coverage.max:''}개</strong><p>입력 정보 {result.design.coverage.coveredFacts}/{result.design.coverage.availableFacts}개 연결 · 확인된 정보로 보완한 지면 {result.design.coverage.addedSections.length}개</p>{result.design.coverage.imageTarget!==undefined&&<p>AI 광고 이미지 {result.design.coverage.imageActual}장 / 권장 {result.design.coverage.imageTarget}장 이상 · 원본 대표 사진 별도</p>}{(result.design.coverage.shortfall||result.design.coverage.imageShortfall)&&<p>{result.design.coverage.reason||'현재 입력으로는 목표 길이를 채우기 어려워요.'} 아래 추가 정보를 보완해 다시 기획하거나 현재 기획안으로 진행할 수 있어요.</p>}</div>}
              {result.design?.patternId&&<p>상품별 디자인 패턴 · {({'fragrance':'향수·디퓨저','beauty':'뷰티','food':'식품','craft':'공예','fashion':'패션','electronics':'전자','living':'생활','other':'일반'} as Record<string,string>)[result.design.patternId]||'일반'}</p>}
              {!!result.design?.designReferences?.length&&<div className="ax-detail-note">
                <strong>디자인 참고 패턴 · {result.design.designReferences.length}개</strong>
                <p>상품 카테고리, 스타일, 사진 수, 강조 항목에 맞는 편집 원리를 검색했어요. 다른 상품의 이미지나 문구는 복제하지 않습니다.</p>
                {result.design.designReferences.map(ref=><div key={ref.id}><p><b>{ref.title}</b> · {ref.reasons.join(' / ')}</p><small>{ref.scope.startsWith('original')?'AX 자체 설계':ref.scope.startsWith('repository_')?'기존 국내 향수 관찰 자료':'공개 상품 설명 구조 참고'}</small></div>)}
              </div>}
              {result.design?.editorialProfile&&<p><strong>편집 디자인:</strong> {({journal:'브랜드 저널형',campaign:'캠페인 포스터형',sensory:'감각 정보형',guide:'구매 가이드형',catalog:'상품 카탈로그형'} as Record<string,string>)[result.design.editorialProfile]||'기본 편집형'} · 기획안과 실제 지면에 연결됩니다.</p>}
              {result.design?.consistencyVersion==='1.0'&&<p>공통 편집 규격 · 4:3 사진 프레임 · 좌우 여백 38px · 원본 비율 보존</p>}
              {result.design?.preservationVersion==='1.0'&&<p>원본 보존 합성을 지정한 실제 상품 사진은 자동 배경 분리 후 합성하며, 실패 시 원본을 유지합니다.</p>}
              {result.design?.visualQualityVersion==='1.0'&&<p>{result.design.production?'큰 상품 사진과 디테일 지면을 구분하고, 원본 비율과 사진·문구의 의미를 맞춰요.':'공통 좌우 정렬, 원본 비율 유지, 의미별 사진 배치.'} AI 제작 시 광고 컷마다 상품 확인 검수를 추가 사용합니다.</p>}
              <p>{result.headline}</p><ol>{result.sections.map((section,i)=><li key={i}><strong>{section.title}</strong><small>{section.body}</small></li>)}</ol>
              {!!result.design?.missingInformation?.length&&<div className="ax-detail-note"><strong>추가하면 좋은 실제 상품 정보</strong>{result.design.missingInformation.map((item,i)=><p key={i}>{item}</p>)}</div>}
              {result.design?.photoRoles&&<div className="ax-detail-note"><strong>등록 사진 활용 계획</strong>{productPhotos.map((photo,i)=><p key={i}>{photo.name} · {photoRoleLabels[photoRole(photo)]} · {result.design?.productPhotoSlots?.includes(i)?'상품 기준 참조':result.design?.moodPhotoSlots?.includes(i)?'분위기 참조':photoRole(photo)==='info'?'별도 설명 이미지':'AI 미선택'}{photo.requiredOriginal?' · 원본 필수 포함':''}</p>)}</div>}
              <h3>광고 이미지 선택</h3>
              <div className="ax-detail-focus">{plannedRoles(result).map(role=><label key={role}>
                <input type="checkbox" disabled={busy} checked={(selectedRoles||plannedRoles(result)).includes(role)}
                  onChange={e=>onToggle(role,e.target.checked)}/>{campaignLabels[role]}</label>)}</div>
              <p>선택한 이미지: {(selectedRoles||plannedRoles(result)).length}장 · 이미지별 크레딧 사용</p>
              <button type="button" disabled={busy||approved} className="ax-detail-primary full" onClick={()=>{void approvePlan();}}>{approved?'✓ 기획안 승인 완료':'기획안 승인'}</button>
            </div>);
}
