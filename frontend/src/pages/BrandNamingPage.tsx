import { DesignNode, DesignText } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { AuthHeader } from '../components/AuthHeader';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';

interface ViewProps {
  className: string;
  name: string;
  nodeId: string;
  showcontent: boolean;
  className2: string;
  showcontent2: boolean;
  className3: string;
  stageProgressVariant: string;
  className4: string;
  taskHeadingVariant: string;
  className5: string;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  showcontent7: boolean;
  className6: string;
  className7: string;
  className8: string;
  className9: string;
  showcontent8: boolean;
  className10: string;
  className11: string;
  className12: string;
  content: string;
  content2: string;
  className13: string;
  labelClassName: string;
  showcontent9: boolean;
  className14: string;
  className15: string;
  className16: string;
  content3: string;
  content4: string;
  showcontent10: boolean;
  showcontent11: boolean;
  className17: string;
  labelClassName2: string;
  showcontent12: boolean;
  className18: string;
  className19: string;
  className20: string;
  content5: string;
  content6: string;
  showcontent13: boolean;
  showcontent14: boolean;
  className21: string;
  labelClassName3: string;
  showcontent15: boolean;
  className22: string;
  name2: string;
  showcontent16: boolean;
  showcontent17: boolean;
  showcontent18: boolean;
  showcontent19: boolean;
  labelClassName4: string;
  label: string;
  showcontent20: boolean;
  as: string;
  labelClassName5: string;
  showcontent21: boolean;
  className23: string;
  content7: string;
  showcontent22: boolean;
  className24: string;
  name3: string;
  className25: string;
  name4: string;
  labelClassName6: string;
  label2: string;
  className26: string;
  name5: string;
  labelClassName7: string;
  label3: string;
  showcontent23: boolean;
  labelClassName8: string;
  showcontent24: boolean;
  className27: string;
  showcontent25: boolean;
  showcontent26: boolean;
  coachVariant: string;
  showcontent27: boolean;
  showcontent28: boolean;
}

const baseView = {
  className: 'ax-c617493620',
  name: '03-05 · naming_b / 콘셉트 B 이름 후보',

  showcontent: false,
  className2: 'ax-6540ca6d95',
  showcontent2: false,
  className3: 'ax-ae02c86c7b',
  stageProgressVariant: 'brand',
  className4: 'ax-b8d0d3aabf',
  taskHeadingVariant: 'naming',
  className5: 'ax-73116ec58a',
  showcontent3: false,
  showcontent4: false,
  showcontent5: false,
  showcontent6: false,
  showcontent7: true,
  className6: 'ax-0f39d486a1',
  className7: 'ax-dd90436f17',
  className8: 'ax-001ac8f5c7',
  className9: 'ax-001ac8f5c7',
  showcontent8: true,
  className10: 'ax-3043cdb6a8',
  className11: 'ax-4c3c5ac993',
  className12: 'ax-a9cbb7f272',
  content: '결온',
  content2: '소재 중심 · 패브릭의 결에 따뜻한 인상을 더한 이름',
  className13: 'ax-2e9f829509',
  labelClassName: 'ax-6239bf3b4c',
  showcontent9: true,
  className14: 'ax-3043cdb6a8',
  className15: 'ax-4c3c5ac993',
  className16: 'ax-a9cbb7f272',
  content3: '머문',
  content4: '공간 중심 · 머무는 순간과 취향을 표현하는 이름',
  showcontent10: false,
  showcontent11: true,
  className17: 'ax-2e9f829509',
  labelClassName2: 'ax-6239bf3b4c',
  showcontent12: true,
  className18: 'ax-3043cdb6a8',
  className19: 'ax-4c3c5ac993',
  className20: 'ax-a9cbb7f272',
  content5: '온결',
  content6: '촉감 중심 · 부드러운 결을 강조하는 이름',
  showcontent13: false,
  showcontent14: true,
  className21: 'ax-2e9f829509',
  labelClassName3: 'ax-6239bf3b4c',
  showcontent15: true,
  className22: 'ax-0ac5aeecfd',
  name2: '이름 추천 옵션',

  showcontent16: false,
  showcontent17: false,
  showcontent18: false,
  showcontent19: true,
  labelClassName4: 'ax-1c36beefcb',
  label: '다른 이름 3개 추천받기',
  showcontent20: true,
  as: 'link',
  labelClassName5: 'ax-1c36beefcb',
  showcontent21: true,
  className23: 'ax-da9b994ff4',
  content7: '재추천 조건: 한글 · 두 글자 · 따뜻한 인상',
  showcontent22: false,
  className24: 'ax-f38f08fa50',
  name3: '브랜드 확정',

  className25: 'ax-63e15e038a',
  name4: '동작 / 후보 다시 비교',

  labelClassName6: 'ax-6239bf3b4c',
  label2: '후보 다시 비교',
  className26: 'ax-46db9e1c2a',
  name5: '동작 / 이 이름 확정 · 판매 계획',

  labelClassName7: 'ax-43043753ae',
  label3: '브랜드 확정 · 홍보 및 SNS',
  showcontent23: true,
  labelClassName8: 'ax-1c36beefcb',
  showcontent24: false,
  className27: 'ax-d4f1713e3e',
  showcontent25: false,
  showcontent26: true,
  coachVariant: 'naming',
  showcontent27: true,
  showcontent28: true,
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  naming: {
    ...baseView,
    name: '03-04 · naming / 이름·메시지 후보',

    nodeId: '2262:2668',
  },
  naming_b: { ...baseView, nodeId: '2262:2806', taskHeadingVariant: 'naming_b' },
  naming_more: {
    ...baseView,
    name: '03-06 · naming_more / 조건별 이름 재추천',

    nodeId: '2262:2944',
    stageProgressVariant: 'naming_more',
    taskHeadingVariant: 'naming_more',
    content: '여온',
    content2: '따뜻한 여운 · 감성 중심',
    content3: '온담',
    content4: '온기를 담다 · 사용 경험 중심',
    content5: '결담',
    content6: '향의 결을 담다 · 감각 중심',
    label: '기존 후보 ‘결온’ 보기',
    as: 'button',
  },
  naming_manual: {
    ...baseView,
    name: '03-07 · naming_manual / 이름 직접 입력',

    nodeId: '2262:3068',
    taskHeadingVariant: 'naming_manual',
    showcontent3: true,
    showcontent4: true,
    showcontent5: true,
    showcontent6: true,
    showcontent7: false,
    showcontent8: false,
    showcontent9: false,
    showcontent12: false,
    showcontent15: false,
    content7: 'LF 입력 예시: ‘온담’을 입력한 상태예요. 저장하면 선택한 이름에 반영돼요.',
    showcontent23: false,
    showcontent24: true,
    coachVariant: 'naming_manual',
  },
  naming_selected: {
    ...baseView,
    name: '03-08 · naming_selected / 이름·메시지 확정',

    nodeId: '2262:3196',
    stageProgressVariant: 'naming_more',
    className5: 'ax-01b17b8217',
    showcontent7: false,
    showcontent8: false,
    showcontent9: false,
    showcontent12: false,
    className22: 'ax-3615585726',
    name2: '선택한 브랜드',

    showcontent16: true,
    showcontent17: true,
    showcontent18: true,
    showcontent19: false,
    showcontent20: false,
    className23: 'ax-d1521165bb',
    content7: '선택한 이름은 소개 페이지와 판매 등록 초안에 함께 반영됩니다.',
    showcontent22: true,
    showcontent23: false,
    showcontent24: true,
    coachVariant: 'naming_selected',
  },
  naming_mermun: {
    ...baseView,
    name: '03-09 · naming_mermun / 머문 선택',

    nodeId: '2262:3298',
    className5: 'ax-01b17b8217',
    showcontent10: true,
    showcontent11: false,
    showcontent15: false,
    showcontent21: false,
    showcontent22: true,
    className24: 'ax-0ac5aeecfd',
    name3: '선택 확인',

    className25: 'ax-f3dec18dc1',
    name4: 'Action / 선택한 이름으로 계속',

    labelClassName6: 'ax-6fb8682562',
    label2: '선택한 이름으로 계속',
    className26: 'ax-ddbcf31705',
    name5: 'Action / 후보 다시 비교',

    labelClassName7: 'ax-1c36beefcb',
    label3: '후보 다시 비교',
    showcontent23: false,
    showcontent24: true,
    coachVariant: 'naming_mermun',
  },
  naming_ongeol: {
    ...baseView,
    name: '03-10 · naming_ongeol / 온결 선택',

    nodeId: '2262:3433',
    className5: 'ax-01b17b8217',
    showcontent13: true,
    showcontent14: false,
    showcontent15: false,
    showcontent21: false,
    showcontent22: true,
    className24: 'ax-0ac5aeecfd',
    name3: '선택 확인',

    className25: 'ax-f3dec18dc1',
    name4: 'Action / 선택한 이름으로 계속',

    labelClassName6: 'ax-6fb8682562',
    label2: '선택한 이름으로 계속',
    className26: 'ax-ddbcf31705',
    name5: 'Action / 후보 다시 비교',

    labelClassName7: 'ax-1c36beefcb',
    label3: '후보 다시 비교',
    showcontent23: false,
    showcontent24: true,
    coachVariant: 'naming_mermun',
  },
  naming_b_2402_4988: {
    ...baseView,
    className: 'ax-9d76ed7e15',
    nodeId: '2402:4988',
    showcontent: true,
    className2: 'ax-0794ade3b1',
    showcontent2: true,
    className3: 'ax-2ff14dd499',
    stageProgressVariant: 'naming_b_2402_4988',
    className4: 'ax-5875bb5a57',
    taskHeadingVariant: 'naming_b_2402_4988',
    className5: 'ax-b51fb88249',
    className6: 'ax-3eb35b7568',
    className7: 'ax-fe81d430e9',
    className8: 'ax-93d6619a55',
    className9: 'ax-93d6619a55',
    className10: 'ax-883b6b37d7',
    className11: 'ax-f3881c5b46',
    className12: 'ax-19b1a87cbc',
    className13: 'ax-a76506ff7e',
    labelClassName: 'ax-4b0d90330b',
    className14: 'ax-883b6b37d7',
    className15: 'ax-f3881c5b46',
    className16: 'ax-19b1a87cbc',
    className17: 'ax-a76506ff7e',
    labelClassName2: 'ax-4b0d90330b',
    className18: 'ax-883b6b37d7',
    className19: 'ax-f3881c5b46',
    className20: 'ax-19b1a87cbc',
    className21: 'ax-a76506ff7e',
    labelClassName3: 'ax-4b0d90330b',
    labelClassName4: 'ax-4b0d90330b',
    labelClassName5: 'ax-4b0d90330b',
    className23: 'ax-6ed1a7b481',
    labelClassName8: 'ax-4b0d90330b',
    className27: 'ax-5912ba338a',
    showcontent25: true,
    showcontent26: false,
    showcontent27: false,
    showcontent28: false,
  },
};

export type BrandNamingPageState =
  | 'naming'
  | 'naming_b'
  | 'naming_more'
  | 'naming_manual'
  | 'naming_selected'
  | 'naming_mermun'
  | 'naming_ongeol'
  | 'naming_b_2402_4988';

/** One page; exported design snapshots are represented as view states. */
export default function BrandNamingPage({ variant = 'naming' }: { variant?: string }) {
  const props = views[variant] || views['naming'];
  return (
    <DesignNode className={props.className} data-name={props.name} data-node-id={props.nodeId}>
      {props.showcontent ? <AuthHeader variant="naming_b_2402_4988" /> : null}
      <DesignNode className={props.className2} data-name="Workspace">
        {props.showcontent2 ? (
          <DesignNode className="ax-cf0bf88c1f" data-name="Left navigation">
            <DesignText className="ax-da306085bf">{'WORKSPACE'}</DesignText>
            <ActionButton
              as="link"
              className="ax-8cbd553117"
              data-name="action|{'to':'home'}"
              labelClassName="ax-063095d838"
              label="프로젝트 홈"
              interaction={{ type: 'navigate', screen: 'home' }}
            />
            <ActionButton
              as="link"
              className="ax-86f24fb224"
              data-name="action|{'to':'plan'}"
              labelClassName="ax-df666e399c"
              label="작업 목록"
              interaction={{ type: 'navigate', screen: 'plan' }}
            />
            <ActionButton
              as="link"
              className="ax-8cbd553117"
              data-name="action|{'to':'results'}"
              labelClassName="ax-063095d838"
              label="결과물 모음"
              interaction={{ type: 'navigate', screen: 'results' }}
            />
            <ActionButton
              as="link"
              className="ax-8cbd553117"
              data-name="action|{'to':'marketing'}"
              labelClassName="ax-063095d838"
              label="홍보 및 SNS"
              interaction={{ type: 'navigate', screen: 'marketing' }}
            />
            <ActionButton
              as="link"
              className="ax-8cbd553117"
              data-name="action|{'to':'analytics'}"
              labelClassName="ax-063095d838"
              label="성과 확인"
              interaction={{ type: 'navigate', screen: 'analytics' }}
            />
            <DesignNode className="ax-c141af3836" data-name="Spacer" />
            <DesignNode className="ax-6e507e192a" data-name="B / workspace help">
              <DesignText className="ax-5e8d6da62f">{'한 단계씩 완성해요'}</DesignText>
              <DesignNode className="ax-8238abf3dc">
                <DesignText className="ax-7519be8e79">{'선택한 내용은 다음'}</DesignText>
                <DesignText className="ax-95907800fd">{'작업의 기준이 됩니다.'}</DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-730e9fffd1">
              <DesignText className="ax-7519be8e79">{'프로젝트 목표'}</DesignText>
              <DesignText className="ax-95907800fd">{'온라인 판매 · 펀딩 · 기타 채널'}</DesignText>
            </DesignNode>
          </DesignNode>
        ) : null}
        <DesignNode className={props.className3} data-name="Main workspace">
          <StageProgress variant={props.stageProgressVariant} />
          <DesignNode className={props.className4} data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className={props.className5} data-name="Task body">
              {props.showcontent3 ? (
                <FormField appearance="standard3" field="브랜드명" value="온담" />
              ) : null}
              {props.showcontent4 ? (
                <FormField
                  appearance="standard3"
                  field="슬로건"
                  value="나의 공간에 머무는 작은 쉼"
                />
              ) : null}
              {props.showcontent5 ? (
                <FormField appearance="standard3" field="말투" value="차분하고 담백하게" />
              ) : null}
              {props.showcontent6 ? (
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name="action|{'to':'naming'}"
                  labelClassName="ax-6239bf3b4c"
                  label="후보 다시 비교"
                  interaction={{ type: 'navigate', screen: 'naming' }}
                />
              ) : null}
              {props.showcontent7 ? (
                <DesignNode className={props.className6} data-name="Panel / 선택한 브랜드 방향">
                  <DesignText className={props.className7}>{'선택한 브랜드 방향'}</DesignText>
                  <DesignText className={props.className8}>{'일상의 작은 쉼'}</DesignText>
                  <DesignText className={props.className9}>
                    {'나의 공간에 머무는 작은 쉼'}
                  </DesignText>
                </DesignNode>
              ) : null}
              {props.showcontent8 ? (
                <DesignNode className={props.className10} data-name="Row / 결온">
                  <DesignNode className={props.className11} data-name="Details">
                    <DesignText className={props.className12}>{props.content}</DesignText>
                    <DesignText className="ax-e7e4e4bd83">{props.content2}</DesignText>
                  </DesignNode>
                  <ActionButton
                    as="link"
                    className={props.className13}
                    data-name="action|{'to':'naming_selected','set':{'brandName':'결온'}}"
                    labelClassName={props.labelClassName}
                    label="이 이름 선택"
                    interaction={{
                      type: 'navigate',
                      screen: 'naming_selected',
                      values: { brandName: '결온' },
                    }}
                  />
                </DesignNode>
              ) : null}
              {props.showcontent9 ? (
                <DesignNode className={props.className14} data-name="Row / 머문">
                  <DesignNode className={props.className15} data-name="Details">
                    <DesignText className={props.className16}>{props.content3}</DesignText>
                    <DesignText className="ax-e7e4e4bd83">{props.content4}</DesignText>
                  </DesignNode>
                  {props.showcontent10 ? (
                    <DesignNode
                      className="ax-63e15e038a"
                      data-name="action|{'to':'naming_selected','set':{'brandName':'머문'}}"
                      interaction={{
                        type: 'navigate',
                        screen: 'naming_selected',
                        values: { brandName: '머문' },
                      }}
                    >
                      <DesignText className="ax-af1e1e59c4">{'✓ 선택됨'}</DesignText>
                    </DesignNode>
                  ) : null}
                  {props.showcontent11 ? (
                    <ActionButton
                      as="link"
                      className={props.className17}
                      data-name="action|{'to':'naming_selected','set':{'brandName':'머문'}}"
                      labelClassName={props.labelClassName2}
                      label="이 이름 선택"
                      interaction={{
                        type: 'navigate',
                        screen: 'naming_selected',
                        values: { brandName: '머문' },
                      }}
                    />
                  ) : null}
                </DesignNode>
              ) : null}
              {props.showcontent12 ? (
                <DesignNode className={props.className18} data-name="Row / 온결">
                  <DesignNode className={props.className19} data-name="Details">
                    <DesignText className={props.className20}>{props.content5}</DesignText>
                    <DesignText className="ax-e7e4e4bd83">{props.content6}</DesignText>
                  </DesignNode>
                  {props.showcontent13 ? (
                    <DesignNode
                      className="ax-63e15e038a"
                      data-name="action|{'to':'naming_selected','set':{'brandName':'온결'}}"
                      interaction={{
                        type: 'navigate',
                        screen: 'naming_selected',
                        values: { brandName: '온결' },
                      }}
                    >
                      <DesignText className="ax-af1e1e59c4">{'✓ 선택됨'}</DesignText>
                    </DesignNode>
                  ) : null}
                  {props.showcontent14 ? (
                    <ActionButton
                      as="link"
                      className={props.className21}
                      data-name="action|{'to':'naming_selected','set':{'brandName':'온결'}}"
                      labelClassName={props.labelClassName3}
                      label="이 이름 선택"
                      interaction={{
                        type: 'navigate',
                        screen: 'naming_selected',
                        values: { brandName: '온결' },
                      }}
                    />
                  ) : null}
                </DesignNode>
              ) : null}
              {props.showcontent15 ? (
                <DesignNode className={props.className22} data-name={props.name2}>
                  {props.showcontent16 ? (
                    <DesignText className="ax-981b2bbee5">{'선택한 브랜드 이름'}</DesignText>
                  ) : null}
                  {props.showcontent17 ? (
                    <DesignText className="ax-6bdf21564e">{'결온'}</DesignText>
                  ) : null}
                  {props.showcontent18 ? (
                    <DesignNode className="ax-7be366f2e8">
                      <DesignText className="ax-2a8bd1889a">
                        {'브랜드 방향: 일상의 작은 쉼'}
                      </DesignText>
                      <DesignText className="ax-2158fa6ddb">
                        {'슬로건: 나의 공간에 머무는 작은 쉼'}
                      </DesignText>
                    </DesignNode>
                  ) : null}
                  {props.showcontent19 ? (
                    <ActionButton
                      as="link"
                      className="ax-ddbcf31705"
                      data-name="Action / 다른 이름 3개 추천받기"
                      labelClassName={props.labelClassName4}
                      label={props.label}
                    />
                  ) : null}
                  {props.showcontent20 ? (
                    <ActionButton
                      as={props.as}
                      className="ax-ddbcf31705"
                      data-name="Action / 직접 입력하기"
                      labelClassName={props.labelClassName5}
                      label="직접 입력하기"
                    />
                  ) : null}
                </DesignNode>
              ) : null}
              {props.showcontent21 ? (
                <DesignText className={props.className23}>{props.content7}</DesignText>
              ) : null}
              {props.showcontent22 ? (
                <DesignNode className={props.className24} data-name={props.name3}>
                  <ActionButton
                    as="link"
                    className={props.className25}
                    data-name={props.name4}
                    labelClassName={props.labelClassName6}
                    label={props.label2}
                  />
                  <ActionButton
                    as="link"
                    className={props.className26}
                    data-name={props.name5}
                    labelClassName={props.labelClassName7}
                    label={props.label3}
                  />
                </DesignNode>
              ) : null}
              {props.showcontent23 ? (
                <ActionButton
                  as="link"
                  className="ax-a76506ff7e"
                  data-name="Action / 브랜드 방향 변경"
                  labelClassName={props.labelClassName8}
                  label="브랜드 방향 변경"
                />
              ) : null}
            </DesignNode>
            {props.showcontent24 ? <TaskGuidance variant="brand" /> : null}
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className27} data-name="AI panel outer spacing">
          {props.showcontent25 || props.showcontent26 ? <AXCoachPanel variant={props.coachVariant} /> : null}
        </DesignNode>
      </DesignNode>
      {props.showcontent27 ? <WorkspaceSidebar /> : null}
      {props.showcontent28 ? <ProjectHeader variant="brand" /> : null}
    </DesignNode>
  );
}
