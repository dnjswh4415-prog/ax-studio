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
  className: string;
  className2: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
  className3: string;
  content: string;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  name2: string;
  label: string;
  showcontent7: boolean;
  coachVariant: string;

  name2Interaction?: StudioInteraction;
}

const baseView = {
  className: 'ax-73116ec58a',
  className2: 'ax-f6c5759e97',
  showcontent: false,
  showcontent2: false,
  showcontent3: true,
  className3: 'ax-4b546d4f53',
  content: '○ B · 취향이 머무는 공간',
  showcontent4: false,
  showcontent5: false,
  showcontent6: true,
  name2:
    "action|{'to':'naming','set':{'brand':'일상의 작은 쉼','slogan':'나의 공간에 머무는 작은 쉼','title':'나의 공간에 머무는 작은 쉼','tone':'차분하고 담백하게'}}",
  name2Interaction: {
    type: 'navigate',
    screen: 'naming',
    values: {
      brand: '일상의 작은 쉼',
      slogan: '나의 공간에 머무는 작은 쉼',
      title: '나의 공간에 머무는 작은 쉼',
      tone: '차분하고 담백하게',
    },
  },
  label: '방향 확정 · 이름 후보 보기',
  showcontent7: false,
  coachVariant: 'brand_a',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  brand: {
    ...baseView,
    name: '03-01 · brand / 콘셉트 선택',

    nodeId: '2262:2332',
    taskHeadingVariant: 'brand',
    className: 'ax-7f88caccd7',
    className2: 'ax-cfa4fd3516',
    showcontent3: false,
    showcontent4: true,
    showcontent5: true,
    showcontent6: false,
    showcontent7: true,
    coachVariant: 'brand',
  },
  brand_a: {
    ...baseView,
    name: '03-02 · brand_a / 콘셉트 A',

    nodeId: '2262:2448',
    taskHeadingVariant: 'brand_a',
    showcontent2: true,
  },
  brand_b: {
    ...baseView,
    name: '03-03 · brand_b / 콘셉트 B',

    nodeId: '2262:2550',
    taskHeadingVariant: 'brand_b',
    showcontent: true,
    className3: 'ax-570c134f86',
    content: '● B · 취향이 머무는 공간',
    name2:
      "action|{'to':'naming_b','set':{'brand':'취향이 머무는 공간','slogan':'나의 취향이 머무는 자리','title':'나의 취향이 머무는 자리','tone':'담백하고 친근하게'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'naming_b',
      values: {
        brand: '취향이 머무는 공간',
        slogan: '나의 취향이 머무는 자리',
        title: '나의 취향이 머무는 자리',
        tone: '담백하고 친근하게',
      },
    },
    label: '선택한 방향 확정',
  },
};

export type BrandConceptPageState = 'brand' | 'brand_a' | 'brand_b';

/** One page; exported design snapshots are represented as view states. */
export default function BrandConceptPage({ variant = 'brand' }: { variant?: string }) {
  const props = views[variant] || views['brand'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="brand" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className={props.className} data-name="Task body">
              <DesignNode className={props.className2} data-name="Concept choices">
                {props.showcontent ? (
                  <DesignLink
                    className="ax-8bf7980805"
                    data-name="action|{'to':'brand_a'}"
                    interaction={{ type: 'navigate', screen: 'brand_a' }}
                  >
                    <DesignText className="ax-460b094628">{'CONCEPT 01'}</DesignText>
                    <DesignText className="ax-c00e28b119">{'○ A · 일상의 작은 쉼'}</DesignText>
                    <DesignNode className="ax-d5f4d54873">
                      <DesignText className="ax-897a3c8a4f">
                        {'차분한 · 부드러운 · 개인적인'}
                      </DesignText>
                      <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                      <DesignText className="ax-897a3c8a4f">
                        {'하루를 마친 공간에 작은 여유를 더해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'작품의 편안한 사용 분위기를 강조해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignLink>
                ) : null}
                {props.showcontent2 ? (
                  <DesignNode
                    className="ax-570c134f86"
                    data-name="action|{'to':'brand_a'}"
                    interaction={{ type: 'navigate', screen: 'brand_a' }}
                  >
                    <DesignText className="ax-460b094628">{'CONCEPT 01'}</DesignText>
                    <DesignText className="ax-c00e28b119">{'● A · 일상의 작은 쉼'}</DesignText>
                    <DesignNode className="ax-d5f4d54873">
                      <DesignText className="ax-897a3c8a4f">
                        {'차분한 · 부드러운 · 개인적인'}
                      </DesignText>
                      <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                      <DesignText className="ax-897a3c8a4f">
                        {'하루를 마친 공간에 작은 여유를 더해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'작품의 편안한 사용 분위기를 강조해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                ) : null}
                {props.showcontent3 ? (
                  <DesignNode
                    className={props.className3}
                    data-name="action|{'to':'brand_b'}"
                    interaction={{ type: 'navigate', screen: 'brand_b' }}
                  >
                    <DesignText className="ax-460b094628">{'CONCEPT 02'}</DesignText>
                    <DesignText className="ax-c00e28b119">{props.content}</DesignText>
                    <DesignNode className="ax-d5f4d54873">
                      <DesignText className="ax-897a3c8a4f">
                        {'담백한 · 감각적인 · 친근한'}
                      </DesignText>
                      <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                      <DesignText className="ax-897a3c8a4f">
                        {'작은 소품으로 자신의 취향을 표현해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'공간을 꾸미는 고객의 선택을 강조해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                ) : null}
                {props.showcontent4 ? (
                  <DesignLink
                    className="ax-4b546d4f53"
                    data-name="action|{'to':'brand_a'}"
                    interaction={{ type: 'navigate', screen: 'brand_a' }}
                  >
                    <DesignText className="ax-460b094628">{'CONCEPT 01'}</DesignText>
                    <DesignText className="ax-c00e28b119">{'○ A · 일상의 작은 쉼'}</DesignText>
                    <DesignNode className="ax-d5f4d54873">
                      <DesignText className="ax-897a3c8a4f">
                        {'차분한 · 부드러운 · 개인적인'}
                      </DesignText>
                      <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                      <DesignText className="ax-897a3c8a4f">
                        {'하루를 마친 공간에 작은 여유를 더해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'작품의 편안한 사용 분위기를 강조해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignLink>
                ) : null}
                {props.showcontent5 ? (
                  <DesignLink
                    className="ax-4b546d4f53"
                    data-name="action|{'to':'brand_b'}"
                    interaction={{ type: 'navigate', screen: 'brand_b' }}
                  >
                    <DesignText className="ax-460b094628">{'CONCEPT 02'}</DesignText>
                    <DesignText className="ax-c00e28b119">{'○ B · 취향이 머무는 공간'}</DesignText>
                    <DesignNode className="ax-d5f4d54873">
                      <DesignText className="ax-897a3c8a4f">
                        {'담백한 · 감각적인 · 친근한'}
                      </DesignText>
                      <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                      <DesignText className="ax-897a3c8a4f">
                        {'작은 소품으로 자신의 취향을 표현해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'공간을 꾸미는 고객의 선택을 강조해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignLink>
                ) : null}
              </DesignNode>
              {props.showcontent6 ? (
                <DesignNode className="ax-0c9c47427b" data-name="Page actions">
                  <ActionButton
                    as="link"
                    className="ax-ecd866f1bd"
                    data-name={props.name2}
                    labelClassName="ax-43043753ae"
                    label={props.label}
                    interaction={props.name2Interaction}
                  />
                </DesignNode>
              ) : null}
              {props.showcontent7 ? (
                <DesignText className="ax-0f1949714b">
                  {'카드를 먼저 선택하면 확정 버튼이 표시돼요.'}
                </DesignText>
              ) : null}
            </DesignNode>
            <TaskGuidance variant="brand" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="brand" />
    </DesignNode>
  );
}
