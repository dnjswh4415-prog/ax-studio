import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskGuidance } from '../components/TaskGuidance';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  document_export: {},
};

export type DocumentExportPageState = 'document_export';

/** One page; exported design snapshots are represented as view states. */
export default function DocumentExportPage({ variant = 'document_export' }: { variant?: string }) {
  const props = views[variant] || views['document_export'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="08-03 · document_export / 문서 내보내기"
      data-node-id="2262:6194"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document_preview" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <DesignText className="ax-71a4d78f50">{'문서 내보내기'}</DesignText>
            <DesignText className="ax-d1521165bb">
              {'준비한 자료를 PDF 문서로 정리해 보관하고 검토할 수 있어요.'}
            </DesignText>
            <DesignNode className="ax-9762ecf680" data-name="내보내기 문서 설정">
              <DesignText className="ax-cedc871c1d">{'판매 준비서'}</DesignText>
              <DesignText className="ax-3f5abd3b01">{'결온'}</DesignText>
              <DesignNode className="ax-8477c07bf8">
                <DesignText className="ax-2a8bd1889a">{'파일 형식   PDF (.pdf)'}</DesignText>
                <DesignText className="ax-2a8bd1889a">{'용지 크기   A4'}</DesignText>
                <DesignText className="ax-2158fa6ddb">
                  {'문서 구성   상품 기획 · 브랜드 · 홍보 문구 · 판매 계획'}
                </DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-b56901550e" data-name="내보내기 작업">
              <ActionButton
                as="link"
                className="ax-46db9e1c2a"
                data-name="AX/Primary"
                labelClassName="ax-43043753ae"
                label="PDF 미리보기"
                interaction={{ type: 'navigate', screen: 'document_preview' }}
              />
              <ActionButton
                as="link"
                className="ax-63e15e038a"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="구성 다시 확인"
                interaction={{ type: 'navigate', screen: 'document' }}
              />
              <ActionButton
                as="link"
                className="ax-63e15e038a"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="프로젝트 홈"
                interaction={{ type: 'navigate', screen: 'plan' }}
              />
              <ActionButton
                as="button"
                className="ax-dfd950a339"
                data-name="문서 준비 완료"
                labelClassName="ax-1c36beefcb"
                label="문서 준비 완료"
              />
            </DesignNode>
            <DesignText className="ax-0be39f5317">
              {
                '시연에서는 문서 형태로 내용을 확인합니다. 내려받아 볼 수 있는 PDF 예시도 함께 제공됩니다.'
              }
            </DesignText>
            <TaskGuidance variant="document" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="document_export" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="document" />
    </DesignNode>
  );
}
