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
  pricing: {},
};

export type PricingPageState = 'pricing';

/** One page; exported design snapshots are represented as view states. */
export default function PricingPage({ variant = 'pricing' }: { variant?: string }) {
  const props = views[variant] || views['pricing'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="05-01 · pricing / 원가·판매가·목표·그래프"
      data-node-id="2262:4577"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="pricing" />
          <DesignNode className="ax-9e914984b1" data-name="Task content">
            <TaskHeading variant="pricing" />
            <DesignNode className="ax-9fea3899b8" data-name="Task body">
              <DesignNode className="ax-2b557a3d5b" data-name="입력 항목">
                <DesignNode className="ax-38ce3c599a" data-name="입력 행">
                  <DesignButton className="ax-0e1e0f6d77" data-name="개당 상품 원가 (원)">
                    <DesignText className="ax-9be53d6492">{'개당 상품 원가 (원)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'12,000'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="전체 제작 수량 (개)">
                    <DesignText className="ax-9be53d6492">{'전체 제작 수량 (개)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'100'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="예상 판매 수량 (개)">
                    <DesignText className="ax-9be53d6492">{'예상 판매 수량 (개)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'80'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="개당 판매 가격 (원)">
                    <DesignText className="ax-9be53d6492">{'개당 판매 가격 (원)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'24,000'}</DesignText>
                  </DesignButton>
                </DesignNode>
                <DesignNode className="ax-38ce3c599a" data-name="입력 행">
                  <DesignButton className="ax-0e1e0f6d77" data-name="건당 실제 배송비 (원)">
                    <DesignText className="ax-9be53d6492">{'건당 실제 배송비 (원)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'3,000'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="고객에게 받는 배송비 (원)">
                    <DesignText className="ax-9be53d6492">{'고객에게 받는 배송비 (원)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'3,000'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="초기 고정비 (원)">
                    <DesignText className="ax-9be53d6492">{'초기 고정비 (원)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'200,000'}</DesignText>
                  </DesignButton>
                  <DesignButton className="ax-0e1e0f6d77" data-name="판매 수수료 (%)">
                    <DesignText className="ax-9be53d6492">{'판매 수수료 (%)'}</DesignText>
                    <DesignText className="ax-cc83adade2">{'5'}</DesignText>
                  </DesignButton>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-f38f08fa50" data-name="계산 작업">
                <ActionButton
                  as="button"
                  className="ax-46db9e1c2a"
                  data-name="동작 / 예상 손익 계산"
                  labelClassName="ax-43043753ae"
                  label="예상 손익 계산"
                />
                <ActionButton
                  as="button"
                  className="ax-63e15e038a"
                  data-name="동작 / 예시값 불러오기"
                  labelClassName="ax-6239bf3b4c"
                  label="예시값 불러오기"
                />
              </DesignNode>
              <DesignNode className="ax-7faffe39fb" data-name="예상 손익 결과">
                <DesignNode className="ax-8c0549cdcc" data-name="매출 + 배송비 수입">
                  <DesignText className="ax-e15f407cda">{'매출 · 배송비 수입 (원)'}</DesignText>
                  <DesignText className="ax-cc83adade2">{'2,160,000'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-8c0549cdcc" data-name="총 지출">
                  <DesignText className="ax-e15f407cda">{'총 지출 (원)'}</DesignText>
                  <DesignText className="ax-cc83adade2">{'1,736,000'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-8c0549cdcc" data-name="예상 손익">
                  <DesignText className="ax-e15f407cda">{'예상 손익 (원)'}</DesignText>
                  <DesignText className="ax-0d7c1d1108">{'424,000'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-8c0549cdcc" data-name="손익분기 판매량">
                  <DesignText className="ax-e15f407cda">{'손익분기 판매량 (개)'}</DesignText>
                  <DesignText className="ax-334f3f3771">{'62'}</DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-35da867f46" data-name="판매 계획 시각화 대시보드">
                <DesignNode className="ax-595eb589bb" data-name="그래프 보기 전환">
                  <DesignNode className="ax-e630f6055d" data-name="그래프 탭 compare">
                    <ActionButton
                      as="button"
                      className="ax-db30c4a0b4"
                      data-name="AX/Secondary"
                      labelClassName="ax-6239bf3b4c"
                      label="매출·비용·손익"
                    />
                  </DesignNode>
                  <DesignNode className="ax-1de4ff8494" data-name="그래프 탭 breakeven">
                    <ActionButton
                      as="button"
                      className="ax-62bcc3c62d"
                      data-name="AX/Secondary"
                      labelClassName="ax-6239bf3b4c"
                      label="손익분기점"
                    />
                    <ActionButton
                      as="button"
                      className="ax-30472041cb"
                      data-name="AX/Primary"
                      labelClassName="ax-43043753ae"
                      label="✓ 손익분기점"
                    />
                  </DesignNode>
                  <DesignNode className="ax-e630f6055d" data-name="그래프 탭 costs">
                    <ActionButton
                      as="button"
                      className="ax-db30c4a0b4"
                      data-name="AX/Secondary"
                      labelClassName="ax-6239bf3b4c"
                      label="비용 구성"
                    />
                  </DesignNode>
                </DesignNode>
                <DesignNode className="ax-ea6053645f" data-name="손익분기점 판매량 그래프">
                  <DesignNode className="ax-c8e3f8b75d" data-name="손익분기점 상태">
                    <DesignText className="ax-6c89981b43">{'얼마나 팔아야 흑자일까요?'}</DesignText>
                    <DesignText className="ax-49dcc73151">
                      {'손익분기점을 넘는 판매 계획이에요.'}
                    </DesignText>
                  </DesignNode>
                  <DesignNode className="ax-7282b1939d" data-name="판매량 수치">
                    <DesignNode className="ax-f3976cf1a2" data-name="예상 판매량">
                      <DesignText className="ax-58111a1a46">{'예상 판매량'}</DesignText>
                      <DesignText className="ax-6bb199994e">{'80'}</DesignText>
                    </DesignNode>
                    <DesignNode className="ax-f3976cf1a2" data-name="손익분기 판매량">
                      <DesignText className="ax-58111a1a46">{'손익분기 판매량'}</DesignText>
                      <DesignText className="ax-9ac0b72b9c">{'62'}</DesignText>
                    </DesignNode>
                    <DesignNode className="ax-69c15de533" data-name="전체 제작 수량">
                      <DesignText className="ax-9709324938">{'전체 제작 수량'}</DesignText>
                      <DesignText className="ax-5763800543">{'100'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-71a288b8f3" data-name="전체 제작 수량 대비 판매량">
                    <DesignNode className="ax-9e76a54890" data-name="판매량 진행 막대">
                      <DesignNode className="ax-72dfadde04" data-name="예상 판매량 비율" />
                    </DesignNode>
                    <DesignNode className="ax-71b65b52d1" data-name="손익분기점 기준선">
                      <DesignNode className="ax-123cdcde8d" data-name="손익분기점 위치" />
                      <DesignNode className="ax-738a31118e" data-name="손익분기점 기준 마커" />
                    </DesignNode>
                    <DesignNode className="ax-c8a8add5ab" data-name="판매량 눈금">
                      <DesignText className="ax-5c4a8c13dd">{'0개'}</DesignText>
                      <DesignText className="ax-aae2a22291">{'100'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignText className="ax-0be39f5317">
                    {'갈색 막대는 예상 판매량, 초록색 기준선은 손익분기점이에요.'}
                  </DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-376ef376d4">
                <DesignText className="ax-897a3c8a4f">
                  {
                    '손익 = 판매 수입 − 제작비·고정비·배송비·수수료  /  손익분기점은 전체 제작비를 회수하는 최소 판매량'
                  }
                </DesignText>
                <DesignText className="ax-6a4f4f832e">
                  {'전체 물량 선제작 · 1개당 1배송 · 원 단위 반올림 · 세금·반품 비용 별도'}
                </DesignText>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="pricing" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="pricing" />
    </DesignNode>
  );
}
