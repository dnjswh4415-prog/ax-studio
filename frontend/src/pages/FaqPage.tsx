import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  faq: {},
};

export type FaqPageState = 'faq';

/** One page; exported design snapshots are represented as view states. */
export default function FaqPage({ variant = 'faq' }: { variant?: string }) {
  const props = views[variant] || views['faq'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="09-09 · faq / 고객 문의 정리"
      data-node-id="2262:7366"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="faq" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <FormField
                appearance="standard3"
                field="언제 배송되나요?"
                value="펀딩 종료 후 21일 이내 순차 출고해요."
              />
              <FormField
                appearance="standard3"
                field="상품 구성은 무엇인가요?"
                value="아로마 패브릭 사쉐 1개예요."
              />
              <FormField
                appearance="standard3"
                field="배송비는 얼마인가요?"
                value="국내 배송비 3,000원이에요."
              />
            </DesignNode>
            <TaskGuidance variant="check" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="share" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="check" />
    </DesignNode>
  );
}
