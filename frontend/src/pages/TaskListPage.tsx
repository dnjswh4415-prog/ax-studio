import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  plan: {},
};

export type TaskListPageState = 'plan';

/** One page; exported design snapshots are represented as view states. */
export default function TaskListPage({ variant = 'plan' }: { variant?: string }) {
  const props = views[variant] || views['plan'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="01-01 · plan / 지금 필요한 작업"
      data-node-id="2262:1413"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignText className="ax-0be39f5317">
                {'원하는 작업부터 시작할 수 있어요. 번호는 추천 순서를 나타내요.'}
              </DesignText>
              <DesignNode className="ax-a527449903" data-name="Row / 상품기획">
                <DesignText className="ax-ab582ba5d7">{'01'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'상품기획 · 지금 추천'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'상품 정보·타깃·사용 장면 정리'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'product'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'product' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 브랜딩">
                <DesignText className="ax-ab582ba5d7">{'02'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'브랜딩'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'브랜드 방향·이름·슬로건 정하기'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'brand'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'brand' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 디자인">
                <DesignText className="ax-ab582ba5d7">{'03'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'홍보 및 SNS'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'홍보 문구·SNS 게시물 초안 준비'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'marketing'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'marketing' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 펀딩 계획">
                <DesignText className="ax-ab582ba5d7">{'04'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'판매 계획'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'원가·제작비·예상 수익 계산'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'pricing'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'pricing' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 제작·배송">
                <DesignText className="ax-ab582ba5d7">{'05'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'제작·배송'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'제작 가능 수량·출고 일정 정리'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'shipping'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'shipping' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 소개 페이지">
                <DesignText className="ax-ab582ba5d7">{'06'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'소개 페이지'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">{'상품 소개·사진·상품 구성'}</DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'story'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'story' }}
                />
              </DesignNode>
              <DesignNode className="ax-a527449903" data-name="Row / 점검·공개">
                <DesignText className="ax-ab582ba5d7">{'07'}</DesignText>
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'점검·공개'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'누락 항목 확인·외부 등록 준비'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'document'}"
                  labelClassName="ax-6239bf3b4c"
                  label="시작하기"
                  interaction={{ type: 'navigate', screen: 'document' }}
                />
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="plan" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant="plan" />
      <ProjectHeader variant="plan" />
    </DesignNode>
  );
}
