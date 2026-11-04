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

interface ViewProps {
  name: string;
  nodeId: string;
  taskHeadingVariant: string;
  showcontent: boolean;
  showcontent2: boolean;
  className: string;
  content: string;
  showcontent3: boolean;
  coachVariant: string;
}

const views: Record<string, ViewProps> = {
  external: {
    name: '09-06 · external / 외부 판매 링크',

    nodeId: '2262:6982',
    taskHeadingVariant: 'external',
    showcontent: false,
    showcontent2: true,
    className: 'ax-0be39f5317',
    content: '검토용 소개 페이지 링크와 별도로 저장해요.',
    showcontent3: false,
    coachVariant: 'share',
  },
  external_saved: {
    name: '09-07 · external_saved / 외부 링크 저장',

    nodeId: '2262:7107',
    taskHeadingVariant: 'external_saved',
    showcontent: true,
    showcontent2: false,
    className: 'ax-d44873f245',
    content: '예시 URL을 사용한 연결 상태 시연입니다.',
    showcontent3: true,
    coachVariant: 'external_saved',
  },
};

export type ExternalLinkPageState = 'external' | 'external_saved';

/** One page; exported design snapshots are represented as view states. */
export default function ExternalLinkPage({ variant = 'external' }: { variant?: string }) {
  const props = views[variant] || views['external'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              {props.showcontent ? (
                <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 참여 링크 연결됨">
                  <DesignText className="ax-5d3ca5ca1e">{'참여 링크 연결됨'}</DesignText>
                  <DesignText className="ax-0adab6a8c5">
                    {'외부 플랫폼에 등록한 펀딩 페이지로 참여를 안내해요.'}
                  </DesignText>
                </DesignNode>
              ) : null}
              {props.showcontent2 ? (
                <FormField
                  appearance="withHint"
                  field="펀딩 참여 URL"
                  value="https://funding.example/project/creator"
                  hint="외부 공개 후 URL을 입력하는 예시예요."
                />
              ) : null}
              <DesignText className={props.className}>{props.content}</DesignText>
              {props.showcontent3 ? (
                <DesignNode className="ax-0c9c47427b" data-name="Page actions">
                  <ActionButton
                    as="link"
                    className="ax-ecd866f1bd"
                    data-name="action|{'to':'marketing'}"
                    labelClassName="ax-43043753ae"
                    label="홍보 준비하기"
                    interaction={{ type: 'navigate', screen: 'marketing' }}
                  />
                </DesignNode>
              ) : null}
            </DesignNode>
            <TaskGuidance variant="check" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="check" />
    </DesignNode>
  );
}
