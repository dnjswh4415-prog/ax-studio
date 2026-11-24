import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskGuidance } from '../components/TaskGuidance';
import DetailPageResultsPanel from '../components/DetailPageResultsPanel';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  document: {},
};

export type DocumentPageState = 'document';

/** One page; exported design snapshots are represented as view states. */
export default function DocumentPage({ variant = 'document' }: { variant?: string }) {
  const props = views[variant] || views['document'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="08-01 · document / 문서 구성 확인"
      data-node-id="2262:5959"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <DesignText className="ax-cf74870e13">{'작성한 내용을 문서로 정리해요'}</DesignText>
            <DesignText className="ax-107ac655e9">
              {'상품 기획부터 홍보·판매 계획까지, 준비한 결과를 한 문서에 담습니다.'}
            </DesignText>
            <DesignNode className="ax-bc4f259544" data-name="문서에 포함할 내용">
              <DesignNode className="ax-e7058d00ba" data-name="포함 항목 / 01  상품 기획">
                <DesignText className="ax-c73dafe851">{'01  상품 기획'}</DesignText>
                <DesignText className="ax-9c06fdccb5">
                  {'향수의 특징 · 고객 · 사용 장면'}
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-e7058d00ba" data-name="포함 항목 / 02  브랜드 소개">
                <DesignText className="ax-c73dafe851">{'02  브랜드 소개'}</DesignText>
                <DesignText className="ax-9c06fdccb5">
                  {'선택한 브랜드 이름 · 슬로건 · 소개 문장'}
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-e7058d00ba" data-name="포함 항목 / 03  홍보 및 SNS">
                <DesignText className="ax-c73dafe851">{'03  홍보 및 SNS'}</DesignText>
                <DesignText className="ax-9c06fdccb5">
                  {'선택한 채널의 홍보 문구와 게시물 초안'}
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-e7058d00ba" data-name="포함 항목 / 04  판매·제작 계획">
                <DesignText className="ax-c73dafe851">{'04  판매·제작 계획'}</DesignText>
                <DesignText className="ax-9c06fdccb5">
                  {'원가 · 수량 · 예상 손익 · 출고 전 확인 사항'}
                </DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-b56901550e" data-name="문서 작업">
              <ActionButton
                as="link"
                className="ax-46db9e1c2a"
                data-name="AX/Primary"
                labelClassName="ax-43043753ae"
                label="문서 미리보기"
              />
              <ActionButton
                as="link"
                className="ax-63e15e038a"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="내보내기 설정"
              />
            </DesignNode>
            <DesignText className="ax-eff1dff260">
              {'내보내기 전 문서에서 누락된 내용과 미정 정보를 확인해주세요.'}
            </DesignText>
            <DesignText className="ax-9b82359965">{'판매 준비 후 이어서 할 작업'}</DesignText>
            <DesignNode className="ax-dcd2a24a50" data-name="추가 작업 연결">
              <ActionButton
                as="link"
                className="ax-a357a6305a"
                data-name="action|{'to':'check'}"
                labelClassName="ax-6239bf3b4c"
                label="공개 준비 점검"
                interaction={{ type: 'navigate', screen: 'check' }}
              />
              <ActionButton
                as="link"
                className="ax-a357a6305a"
                data-name="action|{'to':'share'}"
                labelClassName="ax-6239bf3b4c"
                label="검토용 링크 공유"
                interaction={{ type: 'navigate', screen: 'share' }}
              />
              <ActionButton
                as="link"
                className="ax-a357a6305a"
                data-name="action|{'to':'external'}"
                labelClassName="ax-6239bf3b4c"
                label="외부 판매 링크"
                interaction={{ type: 'navigate', screen: 'external' }}
              />
              <ActionButton
                as="link"
                className="ax-a357a6305a"
                data-name="action|{'to':'marketing_schedule'}"
                labelClassName="ax-6239bf3b4c"
                label="홍보 일정"
                interaction={{ type: 'navigate', screen: 'marketing_schedule' }}
              />
            </DesignNode>
            <DetailPageResultsPanel />
            <TaskGuidance variant="document" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="document" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant="document" />
      <ProjectHeader variant="document" />
    </DesignNode>
  );
}
