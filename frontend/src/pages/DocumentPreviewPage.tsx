import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  document_preview: {},
};

export type DocumentPreviewPageState = 'document_preview';

/** One page; exported design snapshots are represented as view states. */
export default function DocumentPreviewPage({
  variant = 'document_preview',
}: {
  variant?: string;
}) {
  const props = views[variant] || views['document_preview'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="08-02 · document_preview / 판매 준비서 미리보기"
      data-node-id="2262:6067"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document_preview" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <DesignText className="ax-71a4d78f50">{'판매 준비서 미리보기'}</DesignText>
            <DesignNode className="ax-5fc0b381e1" data-name="문서 도구">
              <ActionButton
                as="link"
                className="ax-2e9f829509"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="목록으로"
              />
              <ActionButton
                as="link"
                className="ax-ecd866f1bd"
                data-name="AX/Primary"
                labelClassName="ax-43043753ae"
                label="내보내기"
              />
              <DesignText className="ax-4ced109da1">{'A4 · 1페이지 · 아래로 스크롤'}</DesignText>
            </DesignNode>
            <DesignNode className="ax-f094807eb5" data-name="스크롤 가능한 문서 보기">
              <DesignNode className="ax-517bb4b62c" data-name="A4 판매 준비서">
                <DesignText className="ax-c201ecaec2">{'AX STUDIO  /  판매 준비서'}</DesignText>
                <DesignText className="ax-5283e8473e">{'결온'}</DesignText>
                <DesignText className="ax-78e21ade0c">
                  {'시그니처 향수 50mL · 나의 공간에 머무는 작은 쉼'}
                </DesignText>
                <DesignText className="ax-c201ecaec2">{'01  상품 기획과 브랜드'}</DesignText>
                <DesignNode className="ax-d1aa85ef0c">
                  <DesignText className="ax-2a8bd1889a">{'상품  향수 50mL · 1병'}</DesignText>
                  <DesignText className="ax-2a8bd1889a">{'지향점  일상의 작은 쉼'}</DesignText>
                  <DesignText className="ax-2a8bd1889a">
                    {'소개  잔잔하게 머무는 향으로 일상에 나만의 분위기를 더하는 향수'}
                  </DesignText>
                  <DesignText className="ax-2158fa6ddb">
                    {'고객  나만의 향과 분위기를 찾는 사람'}
                  </DesignText>
                </DesignNode>
                <DesignText className="ax-c201ecaec2">{'02  홍보 및 SNS 초안'}</DesignText>
                <DesignNode className="ax-f5d21e5e92">
                  <DesignText className="ax-2a8bd1889a">
                    {'나의 일상에 머무는 작은 쉼, 결온을 소개해요.'}
                  </DesignText>
                  <DesignText className="ax-2a8bd1889a">
                    {'은은하고 잔잔한 향으로 나만의 분위기를 더해보세요.'}
                  </DesignText>
                  <DesignText className="ax-2a8bd1889a">
                    {'당신의 하루에는 어떤 향이 어울리나요?'}
                  </DesignText>
                  <DesignText className="ax-2158fa6ddb">
                    {'#향수 #시그니처향 #일상의쉼 #나만의향'}
                  </DesignText>
                </DesignNode>
                <DesignText className="ax-c201ecaec2">{'03  판매·제작 계획'}</DesignText>
                <DesignNode className="ax-4c9f36e130" data-name="판매 가격">
                  <DesignText className="ax-c27f3f3968">{'판매 가격'}</DesignText>
                  <DesignText className="ax-7b61e6c435">{'24,000'}</DesignText>
                  <DesignText className="ax-a565741c86">{'원'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-4c9f36e130" data-name="제작 수량">
                  <DesignText className="ax-c27f3f3968">{'제작 수량'}</DesignText>
                  <DesignText className="ax-7b61e6c435">{'100'}</DesignText>
                  <DesignText className="ax-a565741c86">{'개'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-4c9f36e130" data-name="예상 판매 수량">
                  <DesignText className="ax-c27f3f3968">{'예상 판매 수량'}</DesignText>
                  <DesignText className="ax-7b61e6c435">{'80'}</DesignText>
                  <DesignText className="ax-a565741c86">{'개'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-4c9f36e130" data-name="예상 손익">
                  <DesignText className="ax-c27f3f3968">{'예상 손익'}</DesignText>
                  <DesignText className="ax-7b61e6c435">{'424,000'}</DesignText>
                  <DesignText className="ax-a565741c86">{'원'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-4c9f36e130" data-name="손익분기 판매량">
                  <DesignText className="ax-c27f3f3968">{'손익분기 판매량'}</DesignText>
                  <DesignText className="ax-7b61e6c435">{'62'}</DesignText>
                  <DesignText className="ax-a565741c86">{'개'}</DesignText>
                </DesignNode>
                <DesignText className="ax-c201ecaec2">{'04  최종 확인'}</DesignText>
                <DesignText className="ax-6d27693b9c">
                  {'실제 제품 정보·사진, 출고일·배송 정책, 판매자·정산 정보를 최종 확인합니다.'}
                </DesignText>
                <DesignText className="ax-78e21ade0c">
                  {'AX Studio · 시연용 문서 미리보기'}
                </DesignText>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="document_preview" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="document" />
    </DesignNode>
  );
}
