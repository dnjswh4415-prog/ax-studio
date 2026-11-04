import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { FormField } from '../components/FormField';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  setup: {},
};

export type SetupPageState = 'setup';

/** One page; exported design snapshots are represented as view states. */
export default function SetupPage({ variant = 'setup' }: { variant?: string }) {
  const props = views[variant] || views['setup'];
  return (
    <DesignNode
      className="ax-ce8548a1b5"
      data-name="00-08 · setup / 준비 상태 입력"
      data-node-id="2262:1337"
    >
      <DesignNode className="ax-2d5c769ec5" data-name="Entry layout">
        <DesignNode className="ax-48cdbe738b" data-name="Page 3 / Main">
          <DesignNode className="ax-6efbea6089" data-name="Form">
            <DesignText className="ax-3e9401885e">{'현재 준비 상태를 알려주세요'}</DesignText>
            <DesignText className="ax-7bfc2923d6">
              {'목표: 온라인 판매 · 펀딩 · 기타 채널 · 준비된 자료와 제작 여건을 알려주세요.'}
            </DesignText>
            <FormField
              appearance="standard"
              field="프로젝트 이름 · 필수"
              value="시그니처 향수 첫 판매"
            />
            <FormField
              appearance="standard"
              field="작품 소개 · 필수"
              value="일상에 나만의 분위기를 더하는 시그니처 향수"
            />
            <FormField
              appearance="standard"
              field="판매 경험 / 준비한 자료"
              value="첫 판매 · 샘플 제작 완료 · 상품 사진 준비 중"
            />
            <FormField
              appearance="standard"
              field="희망 일정 / 제약 조건 · 선택"
              value="11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능"
            />
            <DesignNode className="ax-23b94bcb81" data-name="Demo / AX 준비 상태 요약">
              <DesignText className="ax-d6f89e33df">{'AX 준비 상태 요약'}</DesignText>
              <DesignNode className="ax-fedd5e432e">
                <DesignText className="ax-897a3c8a4f">
                  {'준비됨: 샘플 제작 / 보완 필요: 타깃·브랜드·소개 자료'}
                </DesignText>
                <DesignText className="ax-6a4f4f832e">
                  {'추천 시작: 상품기획 / 제작 기준: 하루 최대 5개'}
                </DesignText>
              </DesignNode>
            </DesignNode>
            <ActionButton
              as="link"
              className="ax-1b44448bce"
              data-name="action|{'to':'home','set':{'status':'샘플 준비됨 · 브랜드 미정 · 소개 페이지 미작성','next':'상품 정보를 정리하고 타깃 고객을 설정해요'}}"
              labelClassName="ax-43043753ae"
              label="프로젝트 시작하기"
              interaction={{
                type: 'navigate',
                screen: 'home',
                values: {
                  status: '샘플 준비됨 · 브랜드 미정 · 소개 페이지 미작성',
                  next: '상품 정보를 정리하고 타깃 고객을 설정해요',
                },
              }}
            />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d252a80e34" data-name="Page 3 / Coach area">
          <AXCoachPanel variant="setup" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader />
    </DesignNode>
  );
}
