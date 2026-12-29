import { useContext, useState } from 'react';
import { StudioContext } from '../interaction';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { applyStageConfirmation } from '../workflowEdits';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskGuidance } from '../components/TaskGuidance';
import asset0 from '../assets/4254593b-eddc-4eaf-9f47-7bd1cb29df46.png';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  sns_preview: {},
};

export type SnsPreviewPageState = 'sns_preview';

/** One page; exported design snapshots are represented as view states. */
export default function SnsPreviewPage({ variant = 'sns_preview' }: { variant?: string }) {
  const props = views[variant] || views['sns_preview'];
  const studio = useContext(StudioContext);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const finish = async () => {
    if (!studio || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const values = projectValues(applyStageConfirmation(studio.values,'sns_channel'));
      await saveAxDraft('sns_preview', values);
      studio.setValue('p3', '완료');
      studio.notice('홍보 콘텐츠를 저장했어요. 5단계 판매 준비를 완료했습니다.');
      studio.navigate('home');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '콘텐츠를 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="04-04 · sns_preview / 결과 확인·확정"
      data-node-id="2262:4386"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="sns_preview" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <DesignNode className="ax-5f630d81dc" data-name="홍보 진행 단계">
              <DesignNode className="ax-e5c1c3026f" data-name="단계 1">
                <DesignText className="ax-885ec0e6f1">{'1  SNS 선택'}</DesignText>
              </DesignNode>
              <DesignNode className="ax-e5c1c3026f" data-name="단계 2">
                <DesignText className="ax-885ec0e6f1">{'2  홍보 형식'}</DesignText>
              </DesignNode>
              <DesignNode className="ax-e5c1c3026f" data-name="단계 3">
                <DesignText className="ax-885ec0e6f1">{'3  구성·분량'}</DesignText>
              </DesignNode>
              <DesignNode className="ax-36fa68d768" data-name="단계 4">
                <DesignText className="ax-fd5b4ed1aa">{'4  결과 확인'}</DesignText>
              </DesignNode>
            </DesignNode>
            <DesignText className="ax-cf74870e13">{'홍보 콘텐츠가 완성됐어요'}</DesignText>
            <DesignText className="ax-eff1dff260">
              {'선택한 채널과 형식에 맞는 콘텐츠를 확인하고 저장하면 5단계가 완료됩니다.'}
            </DesignText>
            <DesignNode className="ax-41dd1cdde0" data-name="선택한 채널과 형식">
              <DesignText className="ax-5d67d2dfae">{'인스타그램'}</DesignText>
              <DesignText className="ax-c43e0af690">{'카드뉴스'}</DesignText>
            </DesignNode>
            <DesignNode className="ax-267775c811" data-name="채널 결과 미리보기 · carousel">
              <DesignNode className="ax-c270a1cf9c" data-name="카드뉴스 화면">
                <DesignText className="ax-fb6c625df0">{'결온'}</DesignText>
                <DesignText className="ax-fb6c625df0">{'첫인상'}</DesignText>
                <DesignNode className="ax-fc3cd372e2" data-name="Rectangle">
                  <img alt="" className="ax-02839c44df" src={asset0} />
                </DesignNode>
                <DesignNode className="ax-76c42f8c3e">
                  <DesignText className="ax-897a3c8a4f">
                    {'오늘 하루, 어떤 향으로 기억되고 싶나요?'}
                  </DesignText>
                  <DesignText className="ax-6a4f4f832e">{'나만의 분위기를 찾아보세요.'}</DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-ac69b47e9f" data-name="채널에 맞는 결과 설명">
                <DesignText className="ax-d5b5381b23">{'게시글·저장·댓글'}</DesignText>
                <DesignText className="ax-734a789bbd">{'카드뉴스'}</DesignText>
                <DesignText className="ax-89f3afc73a">{'5장'}</DesignText>
                <DesignText className="ax-d5b5381b23">{'저장 유도'}</DesignText>
                <DesignText className="ax-ca60ab55e3">
                  {
                    '1. 첫인상  →  2. 브랜드 이야기  →  3. 향의 분위기  →  4. 제품 특징  →  5. 마무리'
                  }
                </DesignText>
                <DesignText className="ax-140aa8127b">
                  {'장별 문구와 제품 이미지를 확인하는 게시물 미리보기'}
                </DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-69f436d60a" data-name="장·장면·섹션 넘기기">
              <ActionButton
                as="button"
                className="ax-048249407b"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="← 이전 내용"
              />
              <DesignText className="ax-620b2f01f1">{'1'}</DesignText>
              <DesignText className="ax-0a98c977b1">{'/'}</DesignText>
              <DesignText className="ax-33d6de8c25">{'5'}</DesignText>
              <DesignText className="ax-aa234d1bfb">{'장'}</DesignText>
              <ActionButton
                as="button"
                className="ax-048249407b"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="다음 내용 →"
                interaction={{ type: 'next' }}
              />
            </DesignNode>
            <DesignNode className="ax-cf347a8bb9" data-name="홍보안 확정">
              <ActionButton
                as="link"
                className="ax-0381bc7dcb"
                data-name="AX/Secondary"
                labelClassName="ax-6239bf3b4c"
                label="← 세부사항 다시 선택"
              />
              <ActionButton
                as="link"
                className="ax-4e1fc571e4"
                data-name="AX/Primary"
                labelClassName="ax-43043753ae"
                label={saving ? '저장 중...' : '홍보 콘텐츠 확정 · 프로젝트 홈 →'}
                onClick={() => { void finish(); }}
              />
            </DesignNode>
            {saveError && <p role="alert" style={{ color: '#c65e4e', fontSize: 12 }}>{saveError}</p>}
            <TaskGuidance variant="sns_preview" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="sns_preview" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="sns_preview" />
    </DesignNode>
  );
}
