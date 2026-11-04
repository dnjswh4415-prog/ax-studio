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

interface ViewProps {}

const views: Record<string, ViewProps> = {
  shipping: {},
};

export type ShippingPageState = 'shipping';

/** One page; exported design snapshots are represented as view states. */
export default function ShippingPage({ variant = 'shipping' }: { variant?: string }) {
  const props = views[variant] || views['shipping'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="06-01 · shipping / 수량·제작·배송 일정"
      data-node-id="2262:4811"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="shipping" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="shipping" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField
                  appearance="standard2"
                  field="제작 방식"
                  value="펀딩 종료 후 수량에 맞춰 제작"
                />
                <FormField appearance="standard2" field="제작 가능 수량" value="하루 최대 5개" />
              </DesignNode>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField
                  appearance="standard2"
                  field="목표 수량 / 제작 기간"
                  value="50개 / 펀딩 종료 다음 날부터 14일간"
                />
                <FormField
                  appearance="standard2"
                  field="검수·포장·출고"
                  value="종료 후 15~21일 · 검수 → 포장 → 순차 출고"
                />
              </DesignNode>
              <DesignNode className="ax-883f164453" data-name="Field row">
                <FormField appearance="standard2" field="초기 보유 수량" value="촬영용 샘플 3개" />
                <FormField
                  appearance="standard2"
                  field="배송비 / 배송 지역"
                  value="3,000원 / 국내"
                />
              </DesignNode>
              <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 수량과 일정 확인">
                <DesignText className="ax-5d3ca5ca1e">{'수량과 일정 확인'}</DesignText>
                <DesignNode className="ax-594a065980">
                  <DesignText className="ax-897a3c8a4f">{'50개 ÷ 하루 5개 = 작업 10일'}</DesignText>
                  <DesignText className="ax-897a3c8a4f">
                    {'제작 14일 중 여유 4일 포함 · 검수·포장·출고 7일 별도'}
                  </DesignText>
                  <DesignText className="ax-6a4f4f832e">
                    {'하루 최대 생산량을 유지하는 조건의 계획이에요.'}
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <TaskGuidance variant="shipping" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="shipping" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="shipping" />
    </DesignNode>
  );
}
