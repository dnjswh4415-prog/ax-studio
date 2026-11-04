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
  marketing_schedule: {},
};

export type MarketingSchedulePageState = 'marketing_schedule';

/** One page; exported design snapshots are represented as view states. */
export default function MarketingSchedulePage({
  variant = 'marketing_schedule',
}: {
  variant?: string;
}) {
  const props = views[variant] || views['marketing_schedule'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="09-08 · marketing_schedule / 홍보 일정"
      data-node-id="2262:7228"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="marketing_schedule" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-3043cdb6a8" data-name="Row / 공개 7일 전">
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'공개 7일 전'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'제작 과정과 작품 의도 소개'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'marketing'}"
                  labelClassName="ax-6239bf3b4c"
                  label="문구 보기"
                  interaction={{ type: 'navigate', screen: 'marketing' }}
                />
              </DesignNode>
              <DesignNode className="ax-3043cdb6a8" data-name="Row / 공개 당일">
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'공개 당일'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'리워드·가격·참여 링크 안내'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'external'}"
                  labelClassName="ax-6239bf3b4c"
                  label="참여 링크 확인"
                  interaction={{ type: 'navigate', screen: 'external' }}
                />
              </DesignNode>
              <DesignNode className="ax-3043cdb6a8" data-name="Row / 마감 3일 전">
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'마감 3일 전'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'마감 일정과 배송 계획 안내'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'shipping'}"
                  labelClassName="ax-6239bf3b4c"
                  label="배송 정보 보기"
                  interaction={{ type: 'navigate', screen: 'shipping' }}
                />
              </DesignNode>
              <DesignText className="ax-d44873f245">
                {'공개일이 확정되면 상대 일정을 실제 날짜로 바꿔요.'}
              </DesignText>
            </DesignNode>
            <TaskGuidance variant="check" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="check_ready" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="check" />
    </DesignNode>
  );
}
