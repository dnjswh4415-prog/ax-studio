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
  className: string;
  heading: string;
  className2: string;
  description: string;
  className3: string;
  name2: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  showcontent7: boolean;
  showcontent8: boolean;
  showcontent9: boolean;
  showcontent10: boolean;
  className4: string;
  continueLayerName: string;
  labelClassName: string;
  continueLabel: string;
  coachVariant?: string;
  continueLayerNameInteraction?: StudioInteraction;
}

const baseView = {
  className: 'ax-3e9401885e',
  className2: 'ax-7bfc2923d6',
  name2: '선택 카드 / 2열',
  showcontent: false,
  showcontent2: false,
  showcontent3: false,
  showcontent4: false,
  showcontent5: false,
  showcontent6: false,
  showcontent7: false,
  showcontent8: false,
  showcontent9: false,
  showcontent10: true,
  className4: 'ax-1b44448bce',
  continueLayerName: "action|{'to':'channel'}",
  continueLayerNameInteraction: { type: 'navigate', screen: 'channel' },
  labelClassName: 'ax-43043753ae',
  continueLabel: '판매 방식 선택하기',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  goal: {
    ...baseView,
    name: '00-04 · goal / 목표 선택',
    nodeId: '2262:1250',
    className: 'ax-e119cb1625',
    heading: '이번 목표를 선택해주세요',
    className2: 'ax-515cc84d13',
    description: '원하는 결과를 선택하면 준비 과정을 안내해요.',
    className3: 'ax-cf347a8bb9',
    showcontent5: true,
    showcontent6: true,
    showcontent10: false,
  },
  goal_selected: {
    ...baseView,
    name: '00-05 · goal_selected / 온라인 판매 준비',
    nodeId: '2262:1269',
    heading: '온라인 판매를 준비할게요',
    description:
        '상품 기획부터 수익 계산, 온라인 판매·펀딩·입점 준비까지 한 프로젝트에서 이어갑니다.',
    className3: 'ax-e3e85de2ed',
    showcontent3: true,
    showcontent4: true,
    showcontent9: true,
    coachVariant: 'goal_selected',
  },
  brand_goal: {
    ...baseView,
    name: '00-09 · brand_goal / 브랜드 정리 목표',
    nodeId: '2262:1371',
    heading: '브랜드 정리가 목표군요',
    description: '브랜드 방향과 핵심 메시지를 정리하고 브랜딩 작업을 시작해요.',
    className3: 'ax-72fd8f357a',
    name2: 'Panel / 선택한 목표',
    showcontent: true,
    showcontent2: true,
    showcontent7: false,
    showcontent8: false,
    showcontent10: true,
    className4: 'ax-3e32f02345',
    continueLayerName: "action|{'to':'brand'}",
    continueLayerNameInteraction: { type: 'navigate', screen: 'brand' },
    labelClassName: 'ax-7de5b3d4f7',
    continueLabel: '브랜딩 시작하기',
    coachVariant: 'brand_goal',
  },
};

export type GoalPageState = 'goal' | 'goal_selected' | 'brand_goal';

/** One page; exported design snapshots are represented as view states. */
export default function GoalPage({ variant = 'goal' }: { variant?: string }) {
  const props = views[variant] || views['goal'];
  return (
      <DesignNode className="ax-ce8548a1b5" data-name={props.name} data-node-id={props.nodeId}>
        <DesignNode className="ax-2d5c769ec5" data-name="Entry layout">
          <DesignNode className="ax-48cdbe738b" data-name="Page 3 / Main">
            <DesignNode className="ax-b2a94d002b" data-name="Form">
              <DesignText className={props.className}>{props.heading}</DesignText>
              <DesignText className={props.className2}>{props.description}</DesignText>
              <DesignNode className={props.className3} data-name={props.name2}>
                {props.showcontent ? (
                    <DesignText className="ax-d6f89e33df">{'선택한 목표'}</DesignText>
                ) : null}
                {props.showcontent2 ? (
                    <DesignText className="ax-cae5f8beb4">{'브랜드 정리'}</DesignText>
                ) : null}
                {props.showcontent3 ? (
                    <DesignNode
                        className="ax-d2a14255ea"
                        data-name="action|{'to':'goal_selected'}"
                        interaction={{ type: 'navigate', screen: 'goal_selected' }}
                    >
                      <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                        <DesignText className="ax-d25e2adfe3">{'온라인 판매'}</DesignText>
                        <DesignNode className="ax-8a7b794c07" data-name="선택됨 / 라디오">
                          <img alt="" className="ax-511e8f31d4" src={asset0} />
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-515cc84d13">
                        {'작품을 상품으로 소개하고 판매할 준비를 해요.'}
                      </DesignText>
                    </DesignNode>
                ) : null}
                {props.showcontent4 ? (
                    <DesignNode
                        className="ax-6d4b41f5fe"
                        data-name="action|{'to':'brand_goal'}"
                        interaction={{ type: 'navigate', screen: 'brand_goal' }}
                    >
                      <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                        <DesignText className="ax-3095c63031">{'브랜드 정리'}</DesignText>
                        <DesignNode className="ax-8a7b794c07" data-name="선택 안 됨 / 라디오">
                          <img alt="" className="ax-511e8f31d4" src={asset1} />
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-515cc84d13">
                        {'브랜드 방향과 메시지를 정리해요.'}
                      </DesignText>
                    </DesignNode>
                ) : null}
                {props.showcontent5 ? (
                    <DesignLink
                        className="ax-6d4b41f5fe"
                        data-name="action|{'to':'goal_selected'}"
                        interaction={{ type: 'navigate', screen: 'goal_selected' }}
                    >
                      <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                        <DesignText className="ax-f94267b88f">{'온라인 판매'}</DesignText>
                        <DesignNode className="ax-8a7b794c07" data-name="선택 안 됨 / 라디오">
                          <img alt="" className="ax-511e8f31d4" src={asset1} />
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-9373c474ff">
                        {'작품을 상품으로 소개하고 판매할 준비를 해요.'}
                      </DesignText>
                    </DesignLink>
                ) : null}
                {props.showcontent6 ? (
                    <DesignLink
                        className="ax-6d4b41f5fe"
                        data-name="action|{'to':'brand_goal'}"
                        interaction={{ type: 'navigate', screen: 'brand_goal' }}
                    >
                      <DesignNode className="ax-35fd2e8ed5" data-name="선택 카드 / 제목과 상태">
                        <DesignText className="ax-f94267b88f">{'브랜드 정리'}</DesignText>
                        <DesignNode className="ax-8a7b794c07" data-name="선택 안 됨 / 라디오">
                          <img alt="" className="ax-511e8f31d4" src={asset1} />
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-9373c474ff">
                        {'브랜드 방향과 메시지를 정리해요.'}
                      </DesignText>
                    </DesignLink>
                ) : null}
              </DesignNode>
              {props.showcontent7 ? (
                  <DesignText className="ax-7bfc2923d6">
                    {'다른 목표의 상세 흐름은 이번 LF 범위에서 생략했어요. 펀딩 시나리오로 화면 구성을 살펴볼 수 있어요.'}
                  </DesignText>
              ) : null}
              {props.showcontent8 ? (
                  <ActionButton
                      as="link"
                      className="ax-1b44448bce"
                      data-name="action|{'to':'channel_selected'}"
                      labelClassName="ax-43043753ae"
                      label="펀딩 시나리오 살펴보기"
                      interaction={{ type: 'navigate', screen: 'channel_selected' }}
                  />
              ) : null}
              {props.showcontent9 ? (
                  <DesignNode className="ax-23b94bcb81" data-name="Demo / 선택한 목표로 준비할 일">
                    <DesignText className="ax-d6f89e33df">{'선택한 목표로 준비할 일'}</DesignText>
                    <DesignNode className="ax-fedd5e432e">
                      <DesignText className="ax-897a3c8a4f">
                        {'상품·브랜드·판매 가격·제작 일정을 정리해요.'}
                      </DesignText>
                      <DesignText className="ax-6a4f4f832e">
                        {'완성한 자료는 온라인 판매, 펀딩, 오프라인 판매용으로 이어서 활용해요.'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
              ) : null}
              {props.showcontent10 ? (
                  <ActionButton
                      as="link"
                      className={props.className4}
                      data-name={props.continueLayerName}
                      labelClassName={props.labelClassName}
                      label={props.continueLabel}
                      interaction={props.continueLayerNameInteraction}
                  />
              ) : null}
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
