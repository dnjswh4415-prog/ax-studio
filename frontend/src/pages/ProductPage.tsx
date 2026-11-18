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
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품명 · 필수" value="시그니처 향수 50mL" />
                <FormField appearance="standard2" field="소재 · 필수" value="향수 원액 · 유리 용기 (예시)" />
              </DesignNode>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="상품 구성" value="유리병 · 분사 펌프 · 캡" />
                <FormField appearance="standard2" field="크기" value="50mL" />
              </DesignNode>
              <FormField appearance="standard3" field="사용 방법" value="옷장이나 침대 곁에 두고 사용해요." />
              <FormField appearance="standard3" field="작품에 담은 의도" value="일상 속 작은 공간에서 잔잔하게 머무는 향을 함께 경험하도록 만들었어요." />
              <DesignText className="ax-d44873f245">{'미정 정보: 향 지속 기간 · 관리 방법 / 확인한 뒤 추가할 수 있어요.'}</DesignText>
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
