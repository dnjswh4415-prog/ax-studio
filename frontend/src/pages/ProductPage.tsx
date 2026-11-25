import { useContext, useEffect } from 'react';
import { DesignNode, DesignText, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';
import { loadProduct } from '../productApi';

export type ProductPageState = 'product';

/** 기존 디자인을 유지하면서 저장된 상품 기본 정보를 불러옵니다. */
export default function ProductPage({ variant = 'product' }: { variant?: string }) {
  void variant;
  const context = useContext(StudioContext);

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
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품명 · 필수" value="예: 시그니처 향수 15mL" required maxLength={200} />
                <FormField appearance="standard2" field="소재 · 필수" value="예: 향수 원액 · 유리 용기" required maxLength={500} />
              </DesignNode>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품 구성" label="상품 구성 · 필수" value="예: 유리병 · 분사 펌프 · 캡" required />
                <FormField appearance="standard2" field="크기" label="크기 · 필수" value="예: 15mL" required maxLength={200} />
              </DesignNode>
              <FormField appearance="standard3" field="사용 방법" label="사용 방법 · 필수" value="예: 실내 공간에 1~2회 분사해서 사용해요." required />
              <FormField appearance="standard3" field="작품에 담은 의도" label="작품에 담은 의도 · 필수" value="예: 일상 공간에서도 간편하게 사용할 수 있도록 만들었어요." required />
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
