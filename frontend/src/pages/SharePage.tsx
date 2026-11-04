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
  share: {},
};

export type SharePageState = 'share';

/** One page; exported design snapshots are represented as view states. */
export default function SharePage({ variant = 'share' }: { variant?: string }) {
  const props = views[variant] || views['share'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="09-05 · share / 검토용 링크 공유"
      data-node-id="2262:6859"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="share" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <FormField
                appearance="standard3"
                field="검토용 공유 링크"
                value="axstudio.example/preview/project"
              />
              <ActionButton
                as="button"
                className="ax-2e9f829509"
                data-name="action|{'to':'export_done'}"
                labelClassName="ax-6239bf3b4c"
                label="링크 복사 예시"
                interaction={{ type: 'navigate', screen: 'export_done' }}
              />
              <DesignText className="ax-da9b994ff4">
                {'시연용 링크예요. 실제 서비스 주소는 발급되지 않아요.'}
              </DesignText>
              <ActionButton
                as="link"
                className="ax-2e9f829509"
                data-name="action|{'to':'results'}"
                labelClassName="ax-6239bf3b4c"
                label="결과물로 돌아가기"
                interaction={{ type: 'navigate', screen: 'results' }}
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
