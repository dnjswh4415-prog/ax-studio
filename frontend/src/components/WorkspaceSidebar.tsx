import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from './ActionButton';

import asset0 from '../assets/01cdfdf5-272e-4214-b939-b2938a7d3f67.svg';
import asset1 from '../assets/2e9dc200-018f-4cd3-b066-b47aee704d0f.svg';
import asset2 from '../assets/01307b40-87d1-415a-a3af-1f9c9b07c062.svg';
import asset3 from '../assets/56f7a92b-4270-40a8-b283-329e2eae4409.svg';
import asset4 from '../assets/00ebe3e4-b1e0-4cc6-a265-b3c973ba7b21.svg';
import asset5 from '../assets/0bae276f-1b91-452d-bb55-a0501b5f9eae.svg';
import asset6 from '../assets/39960995-01a7-4aea-906b-40010511de33.svg';
import asset7 from '../assets/90ffe25d-e534-4443-9187-d742bb908d48.svg';

interface InternalViewProps {
  className: string;
  className2: string;
  className3: string;
  className4: string;
  showcontent: boolean;
  showcontent2: boolean;
  className5: string;
  className6: string;
  className7: string;
  className8: string;
  className9: string;
  className10: string;
  className11: string;
  className12: string;
  showcontent3: boolean;
  showcontent4: boolean;
  className13: string;
  className14: string;
  showcontent5: boolean;
  showcontent6: boolean;
  className15: string;
  showcontent7: boolean;
  className16: string;
  className17: string;
  showcontent8: boolean;
  src: string;
  showcontent9: boolean;
  className18: string;
  content: string;
  showcontent10: boolean;
  className19: string;
  className20: string;
  className21: string;
  showcontent11: boolean;
  className22: string;
  className23: string;
  showcontent12: boolean;
  src2: string;
  showcontent13: boolean;
  src3: string;
  className24: string;
  content2: string;
  showcontent14: boolean;
  showcontent15: boolean;
  className25: string;
  className26: string;
  showcontent16: boolean;
  src4: string;
  showcontent17: boolean;
  src5: string;
  className27: string;
  content3: string;
  showcontent18: boolean;
  showcontent19: boolean;
  className28: string;
  src6: string;
  className29: string;
  content4: string;
  showcontent20: boolean;
  showcontent21: boolean;
  className30: string;
  src7: string;
  className31: string;
  content5: string;
  showcontent22: boolean;
  showcontent23: boolean;
  className32: string;
  className33: string;
  showcontent24: boolean;
  showcontent25: boolean;
  src8: string;
  className34: string;
  content6: string;
  showcontent26: boolean;
  className35: string;
  showcontent27: boolean;
  className36: string;
  className37: string;
  className38: string;
  className39: string;
  className40: string;
  className41: string;
  className42: string;
  className43: string;
  className44: string;
  className45: string;
  className46: string;
  showtext: boolean;
  className47: string;
}

const baseAppearance = {
  className: 'ax-84c64dd2b0',
  className2: 'ax-bd31cd77a3',
  className3: 'ax-bb3fb3f04b',
  className4: 'ax-733de8f7e6',
  showcontent: false,
  showcontent2: true,
  className5: 'ax-e7368177d0',
  className6: 'ax-33f3ed200f',
  className7: 'ax-ac8ddb3e77',
  className8: 'ax-024304449a',
  className9: 'ax-1da19a5284',
  className10: 'ax-07b54d9c42',
  className11: 'ax-dd1e6bea12',
  className12: 'ax-f1b9dbcb74',
  showcontent3: false,
  showcontent4: false,
  className13: 'ax-477ef70956',
  className14: 'ax-051c87ab5d',
  showcontent5: false,
  showcontent6: true,
  className15: 'ax-75e08b1b8a',
  showcontent7: false,
  className16: 'ax-6ce8e870a4',
  className17: 'ax-051c87ab5d',
  showcontent8: false,
  src: asset6,
  showcontent9: true,
  className18: 'ax-842cb9b80e',
  content: '작업 목록',
  showcontent10: true,
  className19: 'ax-deecf89366',
  className20: 'ax-39647a90a4',
  className21: 'ax-a095409b99',
  showcontent11: true,
  className22: 'ax-477ef70956',
  className23: 'ax-051c87ab5d',
  showcontent12: false,
  src2: asset7,
  showcontent13: true,
  src3: asset0,
  className24: 'ax-75e08b1b8a',
  content2: '홈',
  showcontent14: false,
  showcontent15: true,
  className25: 'ax-6ce8e870a4',
  className26: 'ax-051c87ab5d',
  showcontent16: false,
  src4: asset3,
  showcontent17: true,
  src5: asset2,
  className27: 'ax-842cb9b80e',
  content3: '작업 목록',
  showcontent18: true,
  showcontent19: false,
  className28: 'ax-477ef70956',
  src6: asset0,
  className29: 'ax-33060fb906',
  content4: '홈',
  showcontent20: false,
  showcontent21: false,
  className30: 'ax-6ce8e870a4',
  src7: asset2,
  className31: 'ax-a5445b64df',
  content5: '작업 목록',
  showcontent22: true,
  showcontent23: false,
  className32: 'ax-3e9c6ca08a',
  className33: 'ax-051c87ab5d',
  showcontent24: false,
  showcontent25: true,
  src8: asset4,
  className34: 'ax-75e08b1b8a',
  content6: '결과물 모음',
  showcontent26: false,
  className35: 'ax-3e9c6ca08a',
  showcontent27: false,
  className36: 'ax-f92cc4e44a',
  className37: 'ax-4caf7b804b',
  className38: 'ax-b9aca91341',
  className39: 'ax-d65a5ba50f',
  className40: 'ax-0cfabb56fb',
  className41: 'ax-e92c2c67b0',
  className42: 'ax-0b8292fd03',
  className43: 'ax-4510718fbd',
  className44: 'ax-97d2cf33f3',
  className45: 'ax-0d575e911e',
  className46: 'ax-a601286a63',
  showtext: true,
  className47: 'ax-8ff1573ba5',
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: {
    ...baseAppearance,
    className12: 'ax-b3cf137654',
    showcontent11: false,
    showcontent15: false,
    showcontent19: true,
    showcontent21: true,
    showcontent26: true,
    showcontent27: true,
  },
  plan: {
    ...baseAppearance,
    showcontent26: true,
    className35: 'ax-30b951346b',
    showcontent27: true,
    className36: 'ax-1bc738355b',
  },
  sns_format: {
    ...baseAppearance,
    showcontent4: true,
    showcontent7: true,
    className22: 'ax-3e9c6ca08a',
    src3: asset4,
    content2: '결과물 모음',
    className25: 'ax-f92cc4e44a',
    src5: asset5,
    className27: 'ax-75e08b1b8a',
    content3: '성과 확인',
    showcontent18: false,
  },
  sns_format_variant_a: {
    ...baseAppearance,
    className: 'ax-5d5fb821d5',
    className2: 'ax-31dffe314e',
    className3: 'ax-a987810644',
    className4: 'ax-2682c3126d',
    showcontent: true,
    showcontent2: false,
    className5: 'ax-6397ce6c81',
    className6: 'ax-4d0bbe70cd',
    className7: 'ax-29de157f92',
    className8: 'ax-1983b33824',
    className9: 'ax-a08b561a76',
    className10: 'ax-e45df56052',
    className11: 'ax-f17521871b',
    className12: 'ax-8ed5c938b9',
    showcontent4: true,
    className13: 'ax-4103bffd43',
    className14: 'ax-7d28cab6b8',
    showcontent5: true,
    showcontent6: false,
    className15: 'ax-9de169ab87',
    showcontent7: true,
    className16: 'ax-ddffdbc257',
    className17: 'ax-7d28cab6b8',
    showcontent8: true,
    showcontent9: false,
    className18: 'ax-99d67539e9',
    className19: 'ax-5aa8465489',
    className20: 'ax-1368e6d0cf',
    className21: 'ax-61b8bdd67f',
    className22: 'ax-4103bffd43',
    className23: 'ax-7d28cab6b8',
    showcontent12: true,
    showcontent13: false,
    className24: 'ax-9de169ab87',
    content2: '결과물 모음',
    className25: 'ax-4103bffd43',
    className26: 'ax-7d28cab6b8',
    showcontent16: true,
    showcontent17: false,
    className27: 'ax-9de169ab87',
    content3: '성과 확인',
    showcontent18: false,
    className37: 'ax-aeeeb9edfc',
    className38: 'ax-f8a23c869b',
    className39: 'ax-9493c2ec96',
    className40: 'ax-eb5219caf9',
    className41: 'ax-e4db4db317',
    className42: 'ax-448abbddd0',
    className43: 'ax-c3ea262199',
    className44: 'ax-62be61a20e',
    className45: 'ax-5aa8465489',
    className46: 'ax-1368e6d0cf',
    className47: 'ax-4e2f853393',
  },
  document: {
    ...baseAppearance,
    showcontent11: false,
    showcontent15: false,
    showcontent19: true,
    className28: 'ax-dba4858de1',
    showcontent21: true,
    className30: 'ax-7f64c9e7d5',
    showcontent23: true,
    showcontent27: true,
    className36: 'ax-1bc738355b',
  },
  analytics: {
    ...baseAppearance,
    showcontent3: true,
    showcontent11: false,
    showcontent15: false,
    showcontent19: true,
    className28: 'ax-7f64c9e7d5',
    src6: asset2,
    className29: 'ax-a5445b64df',
    content4: '작업 목록',
    showcontent20: true,
    showcontent21: true,
    className30: 'ax-30b951346b',
    src7: asset4,
    className31: 'ax-33060fb906',
    content5: '결과물 모음',
    showcontent22: false,
    showcontent23: true,
    className32: 'ax-f92cc4e44a',
    src8: asset5,
    content6: '성과 확인',
  },
  sns_channel_variant: {
    ...baseAppearance,
    className: 'ax-f85d0fc36d',
    className2: 'ax-31dffe314e',
    className3: 'ax-a987810644',
    className4: 'ax-2682c3126d',
    showcontent: true,
    showcontent2: false,
    className5: 'ax-6397ce6c81',
    className6: 'ax-4d0bbe70cd',
    className7: 'ax-29de157f92',
    className8: 'ax-1983b33824',
    className9: 'ax-a08b561a76',
    className10: 'ax-e45df56052',
    className11: 'ax-f17521871b',
    className12: 'ax-8ed5c938b9',
    showcontent7: true,
    className16: 'ax-4103bffd43',
    className17: 'ax-7d28cab6b8',
    showcontent8: true,
    src: asset1,
    showcontent9: false,
    className18: 'ax-9de169ab87',
    content: '홈',
    showcontent10: false,
    className22: 'ax-ddffdbc257',
    className23: 'ax-7d28cab6b8',
    showcontent12: true,
    src2: asset6,
    showcontent13: false,
    className24: 'ax-99d67539e9',
    content2: '작업 목록',
    showcontent14: true,
    className25: 'ax-4103bffd43',
    className26: 'ax-7d28cab6b8',
    showcontent16: true,
    src4: asset7,
    showcontent17: false,
    className27: 'ax-9de169ab87',
    content3: '결과물 모음',
    showcontent18: false,
    showcontent23: true,
    className32: 'ax-4103bffd43',
    className33: 'ax-7d28cab6b8',
    showcontent24: true,
    showcontent25: false,
    className34: 'ax-9de169ab87',
    content6: '성과 확인',
    className37: 'ax-aeeeb9edfc',
    className38: 'ax-f8a23c869b',
    className39: 'ax-9493c2ec96',
    className40: 'ax-eb5219caf9',
    className41: 'ax-e4db4db317',
    className42: 'ax-448abbddd0',
    className43: 'ax-c3ea262199',
    className44: 'ax-62be61a20e',
    className45: 'ax-5aa8465489',
    className46: 'ax-2a72e6104d',
    showtext: false,
  },
};

export interface WorkspaceSidebarProps {
  variant?: string;
}

type SessionUser = {
  id?: number;
  email?: string;
  name?: string;
  role?: string;
};

/** 로그인 응답에 저장된 사용자 정보를 화면 표시용으로만 읽는다. */
function getSessionUser(): SessionUser | null {
  try {
    const raw = sessionStorage.getItem('ax_user');
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as SessionUser;
  } catch {
    return null;
  }
}

export function WorkspaceSidebar({ variant = 'default' }: WorkspaceSidebarProps) {
  const props = appearances[variant] || appearances.default;
  const user = getSessionUser();
  const userName = typeof user?.name === 'string' && user.name.trim()
      ? user.name.trim()
      : '사용자';
  const displayName = userName.endsWith('님') ? userName : `${userName}님`;
  const avatarInitial = userName.charAt(0);
  return (
      <DesignNode className={props.className} data-name="Sidebar">
        <DesignNode className={props.className2} data-name="Container">
          <DesignNode className={props.className3} data-name="Text">
            <DesignText className={props.className4}>{'AX'}</DesignText>
          </DesignNode>
          {props.showcontent ? (
              <DesignText className="ax-33b077703c">{'AX Studio'}</DesignText>
          ) : null}
          {props.showcontent2 ? (
              <DesignNode className="ax-1bb430c4c3">
                <DesignText className="ax-c5850b4a6e">{'AX'}</DesignText>
                <DesignText className="ax-ab0faec111">{'Studio'}</DesignText>
              </DesignNode>
          ) : null}
        </DesignNode>
        <DesignNode className={props.className5} data-name="Container">
          <DesignNode className={props.className6} data-name="Container">
            <DesignText className={props.className7}>{'WORKSPACE'}</DesignText>
          </DesignNode>
          <DesignNode className={props.className8} data-name="Heading 4">
            <DesignText className={props.className9}>{`${displayName}의 작업 공간`}</DesignText>
          </DesignNode>
          <DesignNode className={props.className10} data-name="Paragraph">
            <DesignText className={props.className11}>{'아이디어가 판매가 되는 곳'}</DesignText>
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className12} data-name="Navigation - 워크스페이스">
          {props.showcontent3 ? (
              <DesignLink
                  className="ax-dba4858de1"
                  data-name="Button"
                  interaction={{ type: 'navigate', screen: 'home' }}
              >
                <DesignNode className="ax-051c87ab5d" data-name="Icon">
                  <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={asset0} />
                  </DesignNode>
                </DesignNode>
                <DesignText className="ax-33060fb906">{'홈'}</DesignText>
              </DesignLink>
          ) : null}
          {props.showcontent4 ? (
              <DesignNode
                  className={props.className13}
                  data-name="Button"
                  interaction={{ type: 'navigate', screen: 'home' }}
              >
                <DesignNode className={props.className14} data-name="Icon">
                  {props.showcontent5 ? <img alt="" className="ax-511e8f31d4" src={asset1} /> : null}
                  {props.showcontent6 ? (
                      <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset0} />
                      </DesignNode>
                  ) : null}
                </DesignNode>
                <DesignText className={props.className15}>{'홈'}</DesignText>
              </DesignNode>
          ) : null}
          {props.showcontent7 ? (
              <DesignNode className={props.className16} data-name="Button" interaction={{ type: 'navigate', screen: props.content === '홈' ? 'home' : props.content === '작업 목록' ? 'plan' : 'document' }}>
                <DesignNode className={props.className17} data-name="Icon">
                  {props.showcontent8 ? <img alt="" className="ax-511e8f31d4" src={props.src} /> : null}
                  {props.showcontent9 ? (
                      <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset2} />
                      </DesignNode>
                  ) : null}
                </DesignNode>
                <DesignText className={props.className18}>{props.content}</DesignText>
                {props.showcontent10 ? (
                    <DesignNode className={props.className19} data-name="Text:align">
                      <DesignNode className={props.className20} data-name="Text">
                        <DesignText className={props.className21}>{'3'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                ) : null}
              </DesignNode>
          ) : null}
          {props.showcontent11 ? (
              <DesignNode className={props.className22} data-name="Button" interaction={{ type: 'navigate', screen: props.content2 === '홈' ? 'home' : props.content2 === '작업 목록' ? 'plan' : 'document' }}>
                <DesignNode className={props.className23} data-name="Icon">
                  {props.showcontent12 ? (
                      <img alt="" className="ax-511e8f31d4" src={props.src2} />
                  ) : null}
                  {props.showcontent13 ? (
                      <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={props.src3} />
                      </DesignNode>
                  ) : null}
                </DesignNode>
                <DesignText className={props.className24}>{props.content2}</DesignText>
                {props.showcontent14 ? (
                    <DesignNode className="ax-5aa8465489" data-name="Text:align">
                      <DesignNode className="ax-1368e6d0cf" data-name="Text">
                        <DesignText className="ax-61b8bdd67f">{'3'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                ) : null}
              </DesignNode>
          ) : null}
          {props.showcontent15 ? (
              <DesignNode className={props.className25} data-name="Button" interaction={{ type: 'navigate', screen: props.content3 === '홈' ? 'home' : props.content3 === '작업 목록' ? 'plan' : props.content3 === '성과 확인' ? 'analytics' : 'document' }}>
                <DesignNode className={props.className26} data-name="Icon">
                  {props.showcontent16 ? (
                      <img alt="" className="ax-511e8f31d4" src={props.src4} />
                  ) : null}
                  {props.showcontent17 ? (
                      <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={props.src5} />
                      </DesignNode>
                  ) : null}
                </DesignNode>
                <DesignText className={props.className27}>{props.content3}</DesignText>
                {props.showcontent18 ? (
                    <DesignNode className="ax-deecf89366" data-name="Text:align">
                      <DesignNode className="ax-39647a90a4" data-name="Text">
                        <DesignText className="ax-a095409b99">{'3'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                ) : null}
              </DesignNode>
          ) : null}
          {props.showcontent19 ? (
              <DesignLink className={props.className28} data-name="Button" interaction={{ type: 'navigate', screen: props.content4 === '홈' ? 'home' : props.content4 === '작업 목록' ? 'plan' : 'document' }}>
                <DesignNode className="ax-051c87ab5d" data-name="Icon">
                  <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={props.src6} />
                  </DesignNode>
                </DesignNode>
                <DesignText className={props.className29}>{props.content4}</DesignText>
                {props.showcontent20 ? (
                    <DesignNode className="ax-deecf89366" data-name="Text:align">
                      <DesignNode className="ax-39647a90a4" data-name="Text">
                        <DesignText className="ax-b57b618c4a">{'3'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                ) : null}
              </DesignLink>
          ) : null}
          {props.showcontent21 ? (
              <DesignLink className={props.className30} data-name="Button" interaction={{ type: 'navigate', screen: props.content5 === '홈' ? 'home' : props.content5 === '작업 목록' ? 'plan' : 'document' }}>
                <DesignNode className="ax-051c87ab5d" data-name="Icon">
                  <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={props.src7} />
                  </DesignNode>
                </DesignNode>
                <DesignText className={props.className31}>{props.content5}</DesignText>
                {props.showcontent22 ? (
                    <DesignNode className="ax-deecf89366" data-name="Text:align">
                      <DesignNode className="ax-39647a90a4" data-name="Text">
                        <DesignText className="ax-b57b618c4a">{'3'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                ) : null}
              </DesignLink>
          ) : null}
          {props.showcontent23 ? (
              <DesignNode className={props.className32} data-name="Button" interaction={{ type: 'navigate', screen: props.content6 === '홈' ? 'home' : props.content6 === '성과 확인' ? 'analytics' : 'document' }}>
                <DesignNode className={props.className33} data-name="Icon">
                  {props.showcontent24 ? <img alt="" className="ax-511e8f31d4" src={asset3} /> : null}
                  {props.showcontent25 ? (
                      <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={props.src8} />
                      </DesignNode>
                  ) : null}
                </DesignNode>
                <DesignText className={props.className34}>{props.content6}</DesignText>
              </DesignNode>
          ) : null}
          {props.showcontent26 ? (
              <DesignLink
                  className={props.className35}
                  data-name="Button"
                  interaction={{ type: 'navigate', screen: 'document' }}
              >
                <DesignNode className="ax-051c87ab5d" data-name="Icon">
                  <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={asset4} />
                  </DesignNode>
                </DesignNode>
                <DesignText className="ax-33060fb906">{'결과물 모음'}</DesignText>
              </DesignLink>
          ) : null}
          {props.showcontent27 ? (
              <DesignLink
                  className={props.className36}
                  data-name="Button"
                  interaction={{ type: 'navigate', screen: 'analytics' }}
              >
                <DesignNode className="ax-051c87ab5d" data-name="Icon">
                  <DesignNode className="ax-ec9f72df44" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={asset5} />
                  </DesignNode>
                </DesignNode>
                <DesignText className="ax-33060fb906">{'성과 확인'}</DesignText>
              </DesignLink>
          ) : null}
          <DesignLink className="ax-detail-sidebar-action" data-name="상세페이지 제작 메뉴"
            interaction={{ type: 'navigate', screen: 'detail_page' }}>
            <span aria-hidden="true">▧</span><span>상세페이지 제작</span>
          </DesignLink>
        </DesignNode>
        <DesignNode className={props.className37} data-name="Container:align">
          <DesignNode className={props.className38} data-name="Container">
            <DesignNode className={props.className39} data-name="Text">
              <DesignText className={props.className40}>{avatarInitial}</DesignText>
            </DesignNode>
            <DesignNode className={props.className41} data-name="Container">
              <DesignText className={props.className42}>{displayName}</DesignText>
              <DesignNode className={props.className43} data-name="Small">
                <DesignText className={props.className44}>{'개인 워크스페이스'}</DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className45} data-name="Text:align">
              <DesignNode className={props.className46} data-name="Text">
                {props.showtext ? <DesignText className={props.className47}>{'⌄'}</DesignText> : null}
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
  );
}

