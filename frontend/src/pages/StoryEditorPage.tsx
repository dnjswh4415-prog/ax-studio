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
import { FormField } from '../components/FormField';

interface ViewProps {
  name: string;
  nodeId: string;
  taskHeadingVariant: string;
  showStoryTitleField: boolean;
  storyTitleValue: string;
  showStoryBodyField: boolean;
  storyBodyValue: string;
  showcontent3: boolean;
  showcontent4: boolean;
  className: string;
  name2: string;
  showcontent5: boolean;
  showcontent6: boolean;
  showcontent7: boolean;
  showcontent8: boolean;
  showcontent9: boolean;
  showcontent10: boolean;
  name3: string;
  label: string;
  showcontent11: boolean;
  showcontent12: boolean;
  coachVariant: string;

  name3Interaction?: StudioInteraction;
}

const baseView = {
  showStoryTitleField: true,
  storyTitleValue: '결온, 나의 공간에 머무는 작은 쉼',
  showStoryBodyField: true,
  storyBodyValue:
    '직접 만든 패브릭의 질감과 향으로 작은 공간에 취향을 더합니다. 옷장이나 침대 곁에 두고 사용해보세요.',
  showcontent3: false,
  showcontent4: false,
  className: 'ax-883f164453',
  name2: 'Media and shipping',

  showcontent5: true,
  showcontent6: true,
  showcontent7: false,
  showcontent8: false,
  showcontent9: false,
  showcontent10: true,
  name3: "action|{'to':'story_photo'}",
  name3Interaction: { type: 'navigate', screen: 'story_photo' },
  label: '사진 관리',
  showcontent11: false,
  showcontent12: true,
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  story: {
    ...baseView,
    name: '07-01 · story / 소개 페이지 초안',

    nodeId: '2262:4938',
    taskHeadingVariant: 'story',
    showStoryTitleField: false,
    showStoryBodyField: false,
    showcontent3: true,
    showcontent4: true,
    className: 'ax-d1c0e49b59',
    name2: 'Photo slots',

    showcontent5: false,
    showcontent6: false,
    showcontent7: true,
    showcontent8: true,
    showcontent9: true,
    coachVariant: 'story',
  },
  story_applied: {
    ...baseView,
    name: '07-02 · story_applied / 내용 편집',

    nodeId: '2262:5075',
    taskHeadingVariant: 'story_applied',
    name3: "action|{'to':'story_manual'}",
    name3Interaction: { type: 'navigate', screen: 'story_manual' },
    label: '문구 직접 수정',
    showcontent11: true,
    showcontent12: false,
    coachVariant: 'story_applied',
  },
  story_manual: {
    ...baseView,
    name: '07-04 · story_manual / 직접 편집',

    nodeId: '2262:5347',
    taskHeadingVariant: 'story_manual',
    storyTitleValue: '하루를 마친 공간에',
    storyBodyValue:
      '침대 곁, 옷장 한쪽. 손으로 만든 패브릭 소품에 향과 취향을 담았어요. 나의 작은 공간에 놓아보세요.',
    showcontent10: false,
    coachVariant: 'story_manual',
  },
  story_edit: {
    ...baseView,
    name: '07-05 · story_edit / 수정 내용 확인',

    nodeId: '2262:5488',
    taskHeadingVariant: 'story_edit',
    name3: "action|{'to':'story_manual'}",
    name3Interaction: { type: 'navigate', screen: 'story_manual' },
    label: '문구 직접 수정',
    coachVariant: 'story_edit',
  },
};

export type StoryEditorPageState = 'story' | 'story_applied' | 'story_manual' | 'story_edit';

/** One page; exported design snapshots are represented as view states. */
export default function StoryEditorPage({ variant = 'story' }: { variant?: string }) {
  const props = views[variant] || views['story'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="story" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              {props.showStoryTitleField ? (
                <FormField appearance="standard3" field="제목" value={props.storyTitleValue} />
              ) : null}
              {props.showStoryBodyField ? (
                <FormField appearance="standard4" field="상품 소개" value={props.storyBodyValue} />
              ) : null}
              {props.showcontent3 ? (
                <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 초안에 사용한 정보">
                  <DesignText className="ax-5d3ca5ca1e">{'초안에 사용한 정보'}</DesignText>
                  <DesignText className="ax-0adab6a8c5">
                    {'상품 정보 · 타깃·차별점 · 선택한 브랜드 · 리워드 24,000원 · 배송비 3,000원'}
                  </DesignText>
                </DesignNode>
              ) : null}
              {props.showcontent4 ? (
                <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 소개 문구 영역">
                  <DesignText className="ax-5d3ca5ca1e">{'소개 문구 영역'}</DesignText>
                  <DesignText className="ax-0adab6a8c5">
                    {'우측 초안을 검토하고 적용하면 이곳에서 편집할 수 있어요.'}
                  </DesignText>
                </DesignNode>
              ) : null}
              <DesignNode className={props.className} data-name={props.name2}>
                {props.showcontent5 ? (
                  <DesignNode className="ax-76f2b62971" data-name="Panel / 사진 자료">
                    <DesignText className="ax-b8a05dd13e">{'사진 자료'}</DesignText>
                    <DesignText className="ax-57cc5dec58">
                      {'사진 미등록 · 대표 사진을 준비해주세요'}
                    </DesignText>
                    <ActionButton
                      as="link"
                      className="ax-2e9f829509"
                      data-name="action|{'to':'story_photo'}"
                      labelClassName="ax-6239bf3b4c"
                      label="사진 추가·순서 변경"
                      interaction={{ type: 'navigate', screen: 'story_photo' }}
                    />
                  </DesignNode>
                ) : null}
                {props.showcontent6 ? (
                  <DesignNode className="ax-54a4cb7115" data-name="Panel / 리워드·배송 정보">
                    <DesignText className="ax-c00e28b119">{'리워드·배송 정보'}</DesignText>
                    <DesignNode className="ax-2cb800a08c">
                      <DesignText className="ax-897a3c8a4f">
                        {'사쉐 1개 24,000원 / 배송비 3,000원'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'펀딩 종료 후 21일 이내 순차 출고'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                ) : null}
                {props.showcontent7 ? (
                  <DesignLink
                    className="ax-593adfd376"
                    data-name="action|{'to':'story_photo'}"
                    interaction={{ type: 'navigate', screen: 'story_photo' }}
                  >
                    <DesignText className="ax-3b26668870">{'대표 사진'}</DesignText>
                    <DesignText className="ax-6dc4a04320">{'사진을 추가해주세요'}</DesignText>
                  </DesignLink>
                ) : null}
                {props.showcontent8 ? (
                  <DesignLink
                    className="ax-593adfd376"
                    data-name="action|{'to':'story_photo'}"
                    interaction={{ type: 'navigate', screen: 'story_photo' }}
                  >
                    <DesignText className="ax-3b26668870">{'소재 상세'}</DesignText>
                    <DesignText className="ax-6dc4a04320">{'사진을 추가해주세요'}</DesignText>
                  </DesignLink>
                ) : null}
                {props.showcontent9 ? (
                  <DesignLink
                    className="ax-593adfd376"
                    data-name="action|{'to':'story_photo'}"
                    interaction={{ type: 'navigate', screen: 'story_photo' }}
                  >
                    <DesignText className="ax-3b26668870">{'사용 장면'}</DesignText>
                    <DesignText className="ax-6dc4a04320">{'사진을 추가해주세요'}</DesignText>
                  </DesignLink>
                ) : null}
              </DesignNode>
              {props.showcontent10 ? (
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name={props.name3}
                  labelClassName="ax-6239bf3b4c"
                  label={props.label}
                  interaction={props.name3Interaction}
                />
              ) : null}
            </DesignNode>
            {props.showcontent11 ? (
              <DesignNode className="ax-5528fba676" data-name="추가 작업 연결">
                <ActionButton
                  as="link"
                  className="ax-de021c3724"
                  data-name="action|{'to':'story_proposal'}"
                  labelClassName="ax-6239bf3b4c"
                  label="AI 수정안 비교"
                  interaction={{ type: 'navigate', screen: 'story_proposal' }}
                />
              </DesignNode>
            ) : null}
            {props.showcontent12 ? <TaskGuidance variant="story" /> : null}
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="story" />
    </DesignNode>
  );
}
