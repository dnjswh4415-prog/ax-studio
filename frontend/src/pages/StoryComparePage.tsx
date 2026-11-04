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
  story_proposal: {},
};

export type StoryComparePageState = 'story_proposal';

/** One page; exported design snapshots are represented as view states. */
export default function StoryComparePage({ variant = 'story_proposal' }: { variant?: string }) {
  const props = views[variant] || views['story_proposal'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="07-03 · story_proposal / 수정안 비교"
      data-node-id="2262:5218"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="story" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="story_proposal" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-f6c5759e97" data-name="Copy comparison">
                <DesignNode className="ax-a3f6d68214" data-name="Panel / 현재 문구">
                  <DesignText className="ax-c00e28b119">{'현재 문구'}</DesignText>
                  <DesignText className="ax-c00e28b119">
                    {'결온, 나의 공간에 머무는 작은 쉼'}
                  </DesignText>
                  <DesignText className="ax-bd4bc0c5c4">
                    {
                      '직접 만든 패브릭의 질감과 향으로 작은 공간에 취향을 더합니다. 옷장이나 침대 곁에 두고 사용해보세요.'
                    }
                  </DesignText>
                </DesignNode>
                <DesignNode className="ax-c86855a382" data-name="Panel / 수정 제안">
                  <DesignText className="ax-c00e28b119">{'수정 제안'}</DesignText>
                  <DesignNode className="ax-d5f4d54873">
                    <DesignText className="ax-897a3c8a4f">{'하루를 마친 공간에'}</DesignText>
                    <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                    <DesignText className="ax-6a4f4f832e">
                      {
                        '침대 곁, 옷장 한쪽. 손으로 만든 패브릭 소품에 향과 취향을 담았어요. 나의 작은 공간에 놓아보세요.'
                      }
                    </DesignText>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
              <ActionButton
                as="link"
                className="ax-2e9f829509"
                data-name="action|{'to':'story_applied'}"
                labelClassName="ax-6239bf3b4c"
                label="현재 문구 유지"
                interaction={{ type: 'navigate', screen: 'story_applied' }}
              />
            </DesignNode>
            <TaskGuidance variant="story" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="story" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="story" />
    </DesignNode>
  );
}
