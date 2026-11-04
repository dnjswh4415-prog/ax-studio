import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';

interface ViewProps {
  name: string;
  nodeId: string;
  taskHeadingVariant: string;
  name2: string;
  content: string;
  name3: string;
  label: string;
  name4: string;
  content2: string;
  name5: string;
  label2: string;
  name6: string;
  content3: string;
  name7: string;
  label3: string;
  showcontent: boolean;
  showcontent2: boolean;
  coachVariant: string;

  name3Interaction?: StudioInteraction;

  name5Interaction?: StudioInteraction;

  name7Interaction?: StudioInteraction;
}

const baseView = {
  name2: 'Row / ✓ 확인 완료 · 상품·브랜드',

  content: '✓ 확인 완료 · 상품·브랜드',
  name3: "action|{'to':'product'}",
  name3Interaction: { type: 'navigate', screen: 'product' },
  label: '내용 보기',
  name4: 'Row / ○ 확인 필요 · 리워드·제작·배송',

  content2: '○ 확인 필요 · 리워드·제작·배송',
  name5: "action|{'to':'shipping'}",
  name5Interaction: { type: 'navigate', screen: 'shipping' },
  label2: '내용 보기',
  name6: 'Row / ○ 확인 필요 · 사진·소개 페이지',

  content3: '○ 확인 필요 · 사진·소개 페이지',
  name7: "action|{'to':'preview'}",
  name7Interaction: { type: 'navigate', screen: 'preview' },
  label3: '미리보기',
  showcontent: false,
  showcontent2: true,
  coachVariant: 'check',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  check: {
    ...baseView,
    name: '09-01 · check / 공개 준비 점검',

    nodeId: '2262:6297',
    taskHeadingVariant: 'check',
    name2: 'Row / ○ 확인 필요 · 상품·브랜드',

    content: '○ 확인 필요 · 상품·브랜드',
    name3: "action|{'to':'check_1'}",
    name3Interaction: { type: 'navigate', screen: 'check_1' },
    label: '확인했어요',
  },
  check_1: {
    ...baseView,
    name: '09-02 · check_1 / 점검 진행 1',

    nodeId: '2262:6437',
    taskHeadingVariant: 'check_1',
    name5: "action|{'to':'check_2'}",
    name5Interaction: { type: 'navigate', screen: 'check_2' },
    label2: '확인했어요',
  },
  check_2: {
    ...baseView,
    name: '09-03 · check_2 / 점검 진행 2',

    nodeId: '2262:6577',
    taskHeadingVariant: 'check_2',
    name4: 'Row / ✓ 확인 완료 · 리워드·제작·배송',

    content2: '✓ 확인 완료 · 리워드·제작·배송',
    name7: "action|{'to':'check_ready'}",
    name7Interaction: { type: 'navigate', screen: 'check_ready' },
    label3: '확인했어요',
  },
  check_ready: {
    ...baseView,
    name: '09-04 · check_ready / 점검 완료',

    nodeId: '2262:6717',
    taskHeadingVariant: 'check_ready',
    name4: 'Row / ✓ 확인 완료 · 리워드·제작·배송',

    content2: '✓ 확인 완료 · 리워드·제작·배송',
    name6: 'Row / ✓ 확인 완료 · 사진·소개 페이지',

    content3: '✓ 확인 완료 · 사진·소개 페이지',
    showcontent: true,
    showcontent2: false,
    coachVariant: 'check_ready',
  },
};

export type ChecklistPageState = 'check' | 'check_1' | 'check_2' | 'check_ready';

/** One page; exported design snapshots are represented as view states. */
export default function ChecklistPage({ variant = 'check' }: { variant?: string }) {
  const props = views[variant] || views['check'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-3043cdb6a8" data-name={props.name2}>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{props.content}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'상품 정보와 선택한 콘셉트가 소개 문구에 반영됐는지 확인'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name={props.name3}
                  labelClassName="ax-6239bf3b4c"
                  label={props.label}
                  interaction={props.name3Interaction}
                />
              </DesignNode>
              <DesignNode className="ax-3043cdb6a8" data-name={props.name4}>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{props.content2}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'가격 24,000원 · 목표 50개 · 21일 이내 출고'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name={props.name5}
                  labelClassName="ax-6239bf3b4c"
                  label={props.label2}
                  interaction={props.name5Interaction}
                />
              </DesignNode>
              <DesignNode className="ax-3043cdb6a8" data-name={props.name6}>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{props.content3}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'사진·문구·모바일 미리보기를 확인'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name={props.name7}
                  labelClassName="ax-6239bf3b4c"
                  label={props.label3}
                  interaction={props.name7Interaction}
                />
              </DesignNode>
              <DesignNode className="ax-3043cdb6a8" data-name="Row / 외부에서 진행 · 펀딩 등록">
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'외부에서 진행 · 펀딩 등록'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'플랫폼에서 준비 완료 후 외부 등록을 진행해요.'}
                  </DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'미등록'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'external'}"
                  labelClassName="ax-6239bf3b4c"
                  label="참여 링크 등록"
                  interaction={{ type: 'navigate', screen: 'external' }}
                />
              </DesignNode>
              {props.showcontent ? (
                <DesignNode className="ax-0c9c47427b" data-name="Page actions">
                  <ActionButton
                    as="link"
                    className="ax-ecd866f1bd"
                    data-name="action|{'to':'results','set':{'p7':'완료','status':'필수 준비 완료 · 외부 공개는 별도 진행','next':'콘텐츠를 내보내고 외부 펀딩을 등록해요'}}"
                    labelClassName="ax-43043753ae"
                    label="준비 완료 · 결과물 보기"
                    interaction={{
                      type: 'navigate',
                      screen: 'results',
                      values: {
                        p7: '완료',
                        status: '필수 준비 완료 · 외부 공개는 별도 진행',
                        next: '콘텐츠를 내보내고 외부 펀딩을 등록해요',
                      },
                    }}
                  />
                </DesignNode>
              ) : null}
              {props.showcontent2 ? (
                <DesignText className="ax-d44873f245">
                  {'확인 필요 항목을 검토한 뒤 준비 완료로 표시할 수 있어요.'}
                </DesignText>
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
