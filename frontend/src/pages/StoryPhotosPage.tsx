import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import asset0 from '../assets/4254593b-eddc-4eaf-9f47-7bd1cb29df46.png';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  story_photo: {},
};

export type StoryPhotosPageState = 'story_photo';

/** One page; exported design snapshots are represented as view states. */
export default function StoryPhotosPage({ variant = 'story_photo' }: { variant?: string }) {
  const props = views[variant] || views['story_photo'];
  return (
    <DesignNode
      className="ax-c617493620"
      data-name="07-06 · story_photo / 사진 등록·정렬"
      data-node-id="2262:5631"
    >
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="story" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant="story_photo" />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignNode className="ax-791a16b88e" data-name="Photo slots">
                <DesignNode
                  className="ax-e1555f9ac8"
                  data-name="action|{'to':'story_photo'}"
                  interaction={{ type: 'navigate', screen: 'story_photo' }}
                >
                  <DesignNode className="ax-658b99f83e" data-name="향수 대표 시연 이미지">
                    <img alt="" className="ax-c03f819814" src={asset0} />
                  </DesignNode>
                  <DesignText className="ax-c93aaae597">{'대표 사진'}</DesignText>
                  <DesignText className="ax-54b478d259">{'AI 생성 시연 이미지 · 1번'}</DesignText>
                </DesignNode>
                <DesignNode
                  className="ax-94f9c9ec41"
                  data-name="action|{'to':'story_photo'}"
                  interaction={{ type: 'navigate', screen: 'story_photo' }}
                >
                  <DesignText className="ax-3b26668870">{'소재 상세'}</DesignText>
                  <DesignText className="ax-6dc4a04320">
                    {'향수 용기 상세 예시 슬롯 · 2번'}
                  </DesignText>
                </DesignNode>
                <DesignNode
                  className="ax-94f9c9ec41"
                  data-name="action|{'to':'story_photo'}"
                  interaction={{ type: 'navigate', screen: 'story_photo' }}
                >
                  <DesignText className="ax-3b26668870">{'사용 장면'}</DesignText>
                  <DesignText className="ax-6dc4a04320">{'공간 사용 예시 슬롯 · 3번'}</DesignText>
                </DesignNode>
              </DesignNode>
              <DesignText className="ax-d44873f245">
                {'현재 순서: 1 대표 사진 → 2 소재 상세 → 3 사용 장면'}
              </DesignText>
              <DesignNode className="ax-3043cdb6a8" data-name="Row / 대표 사진">
                <DesignNode className="ax-4c3c5ac993" data-name="Details">
                  <DesignText className="ax-a9cbb7f272">{'대표 사진'}</DesignText>
                  <DesignText className="ax-e7e4e4bd83">
                    {'선택한 향수 캠페인 이미지 · 미리보기에 반영'}
                  </DesignText>
                </DesignNode>
                <ActionButton
                  as="button"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'story_applied','set':{'photo':'대표·소재·사용 장면 사진 등록됨','photoState':'확인 완료'}}"
                  labelClassName="ax-6239bf3b4c"
                  label="대표로 지정"
                  interaction={{
                    type: 'navigate',
                    screen: 'story_applied',
                    values: { photo: '대표·소재·사용 장면 사진 등록됨', photoState: '확인 완료' },
                  }}
                />
              </DesignNode>
              <DesignNode className="ax-0c9c47427b" data-name="Page actions">
                <ActionButton
                  as="link"
                  className="ax-ecd866f1bd"
                  data-name="action|{'to':'story_applied','set':{'photo':'대표·소재·사용 장면 사진 등록됨','photoState':'확인 완료'}}"
                  labelClassName="ax-43043753ae"
                  label="사진 등록·순서 저장"
                  interaction={{
                    type: 'navigate',
                    screen: 'story_applied',
                    values: { photo: '대표·소재·사용 장면 사진 등록됨', photoState: '확인 완료' },
                  }}
                />
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-5528fba676" data-name="추가 작업 연결">
              <ActionButton
                as="link"
                className="ax-de021c3724"
                data-name="action|{'to':'story'}"
                labelClassName="ax-6239bf3b4c"
                label="소개 문구 검토"
                interaction={{ type: 'navigate', screen: 'story' }}
              />
            </DesignNode>
            <TaskGuidance variant="story" />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="story_photo" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="story" />
    </DesignNode>
  );
}
