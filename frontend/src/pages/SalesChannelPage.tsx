import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import asset0 from '../assets/2b80fa0a-fed1-4f8a-885e-1228133c4dba.svg';
import asset1 from '../assets/1c2d9a6a-417f-4bcd-96f2-ed4565c0e445.svg';

interface ViewProps {
  name: string;
  nodeId: string;
  content: string;
  content2: string;
  className: string;
  name2: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  className2: string;
  showcontent6: boolean;
  showcontent7: boolean;
  name3: string;
  label: string;
  label2: string;
  coachVariant: string;

  name3Interaction?: StudioInteraction;
}

const baseView = {
  name2: '선택 카드 / 2열',

  showcontent: false,
  showcontent2: false,
  showcontent3: false,
  showcontent4: false,
  showcontent5: true,
  className2: 'ax-6d4b41f5fe',
  showcontent6: false,
  showcontent7: true,
  name3: "action|{'to':'setup'}",
  name3Interaction: { type: 'navigate', screen: 'setup' },
  label: '선택하고 계속하기',
  label2: '목표 다시 선택',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  channel: {
    ...baseView,
    name: '00-06 · channel / 판매 방식 선택',

    nodeId: '2262:1293',
    content: '판매 방식을 선택해주세요',
    content2: '작품을 판매할 방법에 따라 준비 항목이 달라져요.',
    className: 'ax-cf347a8bb9',
    showcontent4: true,
    showcontent7: false,
    coachVariant: 'channel',
  },
  channel_selected: {
    ...baseView,
    name: '00-07 · channel_selected / 판매 방식 확정',

    nodeId: '2262:1314',
    content: '첫 펀딩을 준비할게요',
    content2: '선택한 판매 방식: 펀딩 판매',
    className: 'ax-e3e85de2ed',
    showcontent3: true,
    className2: 'ax-8bdf0d60a9',
    coachVariant: 'channel_selected',
  },
  store_goal: {
    ...baseView,
    name: '00-10 · store_goal / 온라인 스토어 목표',

    nodeId: '2262:1392',
    content: '온라인 스토어가 목표군요',
    content2: '이번 LF 시연은 첫 펀딩 준비 경로를 중심으로 구성했어요.',
    className: 'ax-72fd8f357a',
    name2: 'Panel / 선택한 목표',

    showcontent: true,
    showcontent2: true,
    showcontent5: false,
    showcontent6: true,
    name3: "action|{'to':'channel_selected'}",
    name3Interaction: { type: 'navigate', screen: 'channel_selected' },
    label: '펀딩 시나리오 살펴보기',
    label2: '다시 선택',
    coachVariant: 'store_goal',
  },
};

export type SalesChannelPageState = 'channel' | 'channel_selected' | 'store_goal';

/** One page; exported design snapshots are represented as view states. */
export default function SalesChannelPage({ variant = 'channel' }: { variant?: string }) {
  const props = views[variant] || views['channel'];
  return (
    <DesignNode className="ax-ce8548a1b5" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-2d5c769ec5" data-name="Entry layout">
        <DesignNode className="ax-48cdbe738b" data-name="Page 3 / Main">
          <DesignNode className="ax-b2a94d002b" data-name="Form">
            <DesignText className="ax-3e9401885e">{props.content}</DesignText>
            <DesignText className="ax-7bfc2923d6">{props.content2}</DesignText>
            <DesignNode className={props.className} data-name={props.name2}>
              {props.showcontent ? (
                <DesignText className="ax-d6f89e33df">{'선택한 목표'}</DesignText>
              ) : null}
              {props.showcontent2 ? (
                <DesignText className="ax-cae5f8beb4">{'온라인 스토어'}</DesignText>
              ) : null}
              {props.showcontent3 ? (
                <DesignNode
                  className="ax-d2a14255ea"
                  data-name="action|{'to':'channel_selected'}"
                  interaction={{ type: 'navigate', screen: 'channel_selected' }}
                >
                  <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                    <DesignText className="ax-d25e2adfe3">{'펀딩 판매'}</DesignText>
                    <DesignNode className="ax-8a7b794c07" data-name="선택됨 / 라디오">
                      <img alt="" className="ax-511e8f31d4" src={asset0} />
                    </DesignNode>
                  </DesignNode>
                  <DesignText className="ax-515cc84d13">
                    {'목표금액·리워드·소개 페이지를 준비해요.'}
                  </DesignText>
                </DesignNode>
              ) : null}
              {props.showcontent4 ? (
                <DesignLink
                  className="ax-6d4b41f5fe"
                  data-name="action|{'to':'channel_selected'}"
                  interaction={{ type: 'navigate', screen: 'channel_selected' }}
                >
                  <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                    <DesignText className="ax-f94267b88f">{'펀딩 판매'}</DesignText>
                    <DesignNode className="ax-8a7b794c07" data-name="선택 안 됨 / 라디오">
                      <img alt="" className="ax-511e8f31d4" src={asset1} />
                    </DesignNode>
                  </DesignNode>
                  <DesignText className="ax-9373c474ff">
                    {'목표금액·리워드·소개 페이지를 준비해요.'}
                  </DesignText>
                </DesignLink>
              ) : null}
              {props.showcontent5 ? (
                <DesignLink
                  className={props.className2}
                  data-name="action|{'to':'store_goal'}"
                  interaction={{ type: 'navigate', screen: 'store_goal' }}
                >
                  <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                    <DesignText className="ax-f94267b88f">{'온라인 스토어'}</DesignText>
                    <DesignNode className="ax-8a7b794c07" data-name="선택 안 됨 / 라디오">
                      <img alt="" className="ax-511e8f31d4" src={asset1} />
                    </DesignNode>
                  </DesignNode>
                  <DesignText className="ax-9373c474ff">
                    {'상시 판매할 상품과 스토어를 준비해요.'}
                  </DesignText>
                </DesignLink>
              ) : null}
            </DesignNode>
            {props.showcontent6 ? (
              <DesignText className="ax-7bfc2923d6">
                {
                  '다른 목표의 상세 흐름은 이번 LF 범위에서 생략했어요. 펀딩 시나리오로 화면 구성을 살펴볼 수 있어요.'
                }
              </DesignText>
            ) : null}
            {props.showcontent7 ? (
              <ActionButton
                as="link"
                className="ax-1b44448bce"
                data-name={props.name3}
                labelClassName="ax-43043753ae"
                label={props.label}
                interaction={props.name3Interaction}
              />
            ) : null}
            <ActionButton
              as="link"
              className="ax-3e32f02345"
              data-name="action|{'to':'goal'}"
              labelClassName="ax-7de5b3d4f7"
              label={props.label2}
              interaction={{ type: 'navigate', screen: 'goal' }}
            />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d252a80e34" data-name="Page 3 / Coach area">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader />
    </DesignNode>
  );
}
