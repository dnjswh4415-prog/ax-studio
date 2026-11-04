import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  analytics: {},
};

export type AnalyticsPageState = 'analytics';

/** One page; exported design snapshots are represented as view states. */
export default function AnalyticsPage({ variant = 'analytics' }: { variant?: string }) {
  const props = views[variant] || views['analytics'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="09-10 · analytics / 공개 후 반응"
      data-node-id="2262:7497"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="analytics" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-f6c5759e97" data-name="Metrics">
                <DesignNode className="ax-a3f6d68214" data-name="Panel / 소개 페이지 방문">
                  <DesignText className="ax-c00e28b119">{'소개 페이지 방문'}</DesignText>
                  <DesignText className="ax-bd4bc0c5c4">{'240회'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-a3f6d68214" data-name="Panel / 외부 참여 링크 클릭">
                  <DesignText className="ax-c00e28b119">{'외부 참여 링크 클릭'}</DesignText>
                  <DesignText className="ax-bd4bc0c5c4">{'36회 · 클릭률 15%'}</DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 개선 가설">
                <DesignText className="ax-5d3ca5ca1e">{'개선 가설'}</DesignText>
                <DesignText className="ax-0adab6a8c5">
                  {
                    '첫 화면에서 리워드 구성과 사용 장면을 더 명확히 보여주면 참여 판단에 도움이 될 수 있어요.'
                  }
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-0c9c47427b" data-name="Page actions">
                <ActionButton
                  as="link"
                  className="ax-ecd866f1bd"
                  data-name="action|{'to':'story_applied'}"
                  labelClassName="ax-43043753ae"
                  label="소개 페이지 개선하기"
                  interaction={{ type: 'navigate', screen: 'story_applied' }}
                />
              </DesignNode>
              <DesignText className="ax-d44873f245">
                {'공개 후 성과 예시이며 실제 집계값이 아니에요.'}
              </DesignText>
            </DesignNode>
            <TaskGuidance variant="check" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="external_saved" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant="analytics" />
      <ProjectHeader variant="check" />
    </DesignNode>
  );
}
