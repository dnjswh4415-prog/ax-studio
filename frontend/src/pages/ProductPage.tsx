import { useContext, useEffect, useState } from 'react';
import { DesignNode, DesignText, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';
import { loadProduct } from '../productApi';
import '../feedback-ui.css';

const examples = {
  '도자기': ['핸드메이드 머그컵','백자토 · 식기용 유약','머그컵 1개','지름 8cm · 높이 9cm','음료를 담아 사용','손으로 빚은 자연스러운 질감'],
  '향·화장품': ['시그니처 향수 15mL','향료 · 유리 용기','유리병 · 분사 펌프 · 캡','15mL','제품 안내에 따라 분사','일상에서 느끼는 편안함'],
  '패브릭·소품': ['수제 파우치','면 원단 · 지퍼','파우치 1개','가로 20cm × 세로 15cm','작은 소지품을 담아 사용','일상에서 오래 쓰는 소품'],
  '기타': ['수제 상품 이름','주재료 · 부재료','본품 · 포함 구성품','가로 × 세로 또는 용량','어디서 어떻게 사용하는지','만든 이유와 전하고 싶은 가치'],
} as const;
type ProductExample = keyof typeof examples;

export type ProductPageState = 'product';

/** 기존 디자인을 유지하면서 저장된 상품 기본 정보를 불러옵니다. */
export default function ProductPage({ variant = 'product' }: { variant?: string }) {
  void variant;
  const context = useContext(StudioContext);
  const [category,setCategory] = useState<ProductExample>('기타');
  const example = examples[category];

  useEffect(() => {
    let active = true;
    loadProduct()
      .then((saved) => {
        if (!active || !context || !saved) return;
        context.hydratePageValues({
          productName: saved.productName ?? '',
          material: saved.material ?? '',
          productContents: saved.productContents ?? '',
          dimensions: saved.dimensions ?? '',
          usageInstructions: saved.usageInstructions ?? '',
          creativeIntent: saved.creativeIntent ?? '',
        });
      })
      .catch((error: unknown) => {
        if (!active || !context) return;
        // 신규 프로젝트의 404는 정상: 아직 작성된 상품 정보가 없음.
        if (error instanceof Error && !error.message.includes('HTTP 404'))
          context.notice(error.message);
      });
    return () => { active = false; };
    // 진입 시 최초 1회만 조회
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DesignNode className="ax-c617493620" data-name="02-01 · product / 기본 정보" data-node-id="2262:1555">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="product" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="product" />
            <DesignNode className="ax-73116ec58a" data-name="Task body" data-coachmark="product-fields">
              <div className="ax-product-example-guide">
                <label>제품 유형별 입력 예시 <select value={category} onChange={e=>setCategory(e.target.value as ProductExample)}>{Object.keys(examples).map(item=><option key={item}>{item}</option>)}</select></label>
                <p>상품명은 판매할 이름, 소재는 실제 사용한 재료, 구성은 구매자가 받는 구성품, 크기는 치수·용량을 적어요. 사용 방법과 만든 이유도 실제 상품에 맞게 작성해 주세요.</p>
                <small>유형을 선택하면 아래 예시만 바뀌어요. 예시는 실제 입력값으로 저장되지 않아요.</small>
              </div>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품명 · 필수" value={'예: '+example[0]} required maxLength={200} />
                <FormField appearance="standard2" field="소재 · 필수" value={'예: '+example[1]} required maxLength={500} />
              </DesignNode>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품 구성" label="상품 구성 · 필수" value={'예: '+example[2]} required />
                <FormField appearance="standard2" field="크기" label="크기 · 필수" value={'예: '+example[3]} required maxLength={200} />
              </DesignNode>
              <FormField appearance="standard3" field="사용 방법" label="사용 방법 · 필수" value={'예: '+example[4]} required />
              <FormField appearance="standard3" field="작품에 담은 의도" label="작품에 담은 의도 · 필수" value={'예: '+example[5]} required />
              <DesignText className="ax-d44873f245">{'위 6개 항목을 모두 작성해야 저장하거나 AI 제안을 받을 수 있어요. 예시 문장은 저장되지 않습니다.'}</DesignText>
            </DesignNode>
            <TaskGuidance />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="product" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="product" />
    </DesignNode>
  );
}
