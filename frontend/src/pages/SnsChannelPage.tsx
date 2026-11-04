import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import asset0 from '../assets/73f5fc55-788d-447b-bb27-60a62f24d935.svg';
import asset1 from '../assets/8e311408-b41e-42cb-8043-a608887f72c2.svg';
import asset2 from '../assets/d080782b-a811-4ecb-8efa-b0c258193ccd.svg';
import asset3 from '../assets/368f4b56-48f6-4eb9-afd0-adaaa0ec75c1.svg';
import asset4 from '../assets/96328795-7397-44cc-8f0a-a6017d4580e4.svg';
import asset5 from '../assets/1c6859f3-93fc-4657-8826-a297ed2d5068.svg';
import asset6 from '../assets/31ab3993-ba78-4972-a588-ee3beb120fe8.svg';
import asset7 from '../assets/2c10ec76-4114-467f-a6a6-8b9d42c73334.svg';

interface ViewProps {
  name: string;
  nodeId: string;
  className: string;
  className2: string;
  showcontent: boolean;
  className3: string;
  showcontent2: boolean;
  className4: string;
  className5: string;
  className6: string;
  className7: string;
  className8: string;
  className9: string;
  className10: string;
  className11: string;
  className12: string;
  className13: string;
  className14: string;
  className15: string;
  className16: string;
  className17: string;
  className18: string;
  className19: string;
  className20: string;
  className21: string;
  className22: string;
  className23: string;
  className24: string;
  className25: string;
  className26: string;
  className27: string;
  className28: string;
  className29: string;
  className30: string;
  className31: string;
  className32: string;
  className33: string;
  name2: string;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  showcontent7: boolean;
  showcontent8: boolean;
  showcontent9: boolean;
  className34: string;
  className35: string;
  showcontent10: boolean;
  showcontent11: boolean;
  showcontent12: boolean;
  showcontent13: boolean;
  className36: string;
  className37: string;
  showcontent14: boolean;
  coachVariant: string;
  showcontent15: boolean;
  showcontent16: boolean;
  showcontent17: boolean;
}

const views: Record<string, ViewProps> = {
  sns_channel: {
    name: '04-01 · sns_channel / SNS 선택',

    nodeId: '2262:3973',
    className: 'ax-0fbe10d742',
    className2: 'ax-2d51a03bb3',
    showcontent: false,
    className3: 'ax-a990490460',
    showcontent2: false,
    className4: 'ax-0f9ccdf6f0',
    className5: 'ax-cdd26ade00',
    className6: 'ax-9ffbb4bcef',
    className7: 'ax-e2ddcfe95b',
    className8: 'ax-064a3357fc',
    className9: 'ax-7f0b2f203b',
    className10: 'ax-82ce858640',
    className11: 'ax-ee685449e6',
    className12: 'ax-00ce064a2f',
    className13: 'ax-8e5731ab12',
    className14: 'ax-bfd62689d4',
    className15: 'ax-f14ea2b6f4',
    className16: 'ax-528d406901',
    className17: 'ax-43b3c7db99',
    className18: 'ax-8e5731ab12',
    className19: 'ax-bfd62689d4',
    className20: 'ax-2d41e77d1b',
    className21: 'ax-872186242c',
    className22: 'ax-ff5fe82e2f',
    className23: 'ax-8e5731ab12',
    className24: 'ax-bfd62689d4',
    className25: 'ax-f14ea2b6f4',
    className26: 'ax-74059eaaa9',
    className27: 'ax-6e87795a6e',
    className28: 'ax-0d2cd6325a',
    className29: 'ax-c284db5774',
    className30: 'ax-b7e9fad15d',
    className31: 'ax-d71c21639c',
    className32: 'ax-77853dcfa0',
    className33: 'ax-2d20f83134',
    name2: 'SNS 선택 · 세로 3개',

    showcontent3: false,
    showcontent4: false,
    showcontent5: false,
    showcontent6: false,
    showcontent7: true,
    showcontent8: true,
    showcontent9: true,
    className34: 'ax-f66b2188be',
    className35: 'ax-9865b57f97',
    showcontent10: false,
    showcontent11: false,
    showcontent12: true,
    showcontent13: true,
    className36: 'ax-ff00bc3641',
    className37: 'ax-01e68526a8',
    showcontent14: true,
    coachVariant: 'sns_channel',
    showcontent15: true,
    showcontent16: true,
    showcontent17: true,
  },
  sns_channel_variant: {
    name: 'Ax Studio - SNS선택',

    nodeId: '2494:1868',
    className: 'ax-63b2c4d76e',
    className2: 'ax-1fff2da026',
    showcontent: true,
    className3: 'ax-601cba69fb',
    showcontent2: true,
    className4: 'ax-b8f29f53ed',
    className5: 'ax-838ea3a5d5',
    className6: 'ax-06d8943cec',
    className7: 'ax-9c79e732a0',
    className8: 'ax-902fad8d85',
    className9: 'ax-3c030163ed',
    className10: 'ax-5fd5a50d69',
    className11: 'ax-d3bc8aa06e',
    className12: 'ax-9c79e732a0',
    className13: 'ax-74013349be',
    className14: 'ax-76812caed4',
    className15: 'ax-fae3cf4816',
    className16: 'ax-95f52a6df8',
    className17: 'ax-9c79e732a0',
    className18: 'ax-74013349be',
    className19: 'ax-76812caed4',
    className20: 'ax-fae3cf4816',
    className21: 'ax-d3bc8aa06e',
    className22: 'ax-9c79e732a0',
    className23: 'ax-74013349be',
    className24: 'ax-76812caed4',
    className25: 'ax-fae3cf4816',
    className26: 'ax-80db870215',
    className27: 'ax-2a66534fad',
    className28: 'ax-03eb1f1372',
    className29: 'ax-f71727b3e8',
    className30: 'ax-4fa716e8f5',
    className31: 'ax-207487c540',
    className32: 'ax-13c266800d',
    className33: 'ax-38cbb33f63',
    name2: 'SNS 선택',

    showcontent3: true,
    showcontent4: true,
    showcontent5: true,
    showcontent6: true,
    showcontent7: false,
    showcontent8: false,
    showcontent9: false,
    className34: 'ax-7a9bc80a3c',
    className35: 'ax-669e175ef6',
    showcontent10: true,
    showcontent11: true,
    showcontent12: false,
    showcontent13: false,
    className36: 'ax-f704f16f59',
    className37: 'ax-46da91460b',
    showcontent14: false,
    coachVariant: 'sns_channel_variant',
    showcontent15: false,
    showcontent16: false,
    showcontent17: false,
  },
};

export type SnsChannelPageState = 'sns_channel' | 'sns_channel_variant';

/** One page; exported design snapshots are represented as view states. */
export default function SnsChannelPage({ variant = 'sns_channel' }: { variant?: string }) {
  const props = views[variant] || views['sns_channel'];
  return (
    <DesignNode className="ax-2f36e5517a" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className={props.className}>
        <DesignNode className={props.className2}>
          {props.showcontent ? <WorkspaceSidebar variant="sns_channel_variant" /> : null}
          <DesignNode className={props.className3} data-name="Container">
            {props.showcontent2 ? <ProjectHeader variant="sns_channel_variant" /> : null}
            <DesignNode className={props.className4} data-name="Container">
              <DesignNode className={props.className5} data-name="Main Content">
                <DesignNode className={props.className6} data-name="Container">
                  <DesignNode className={props.className7} data-name="Button">
                    <DesignNode className={props.className8} data-name="Text">
                      <DesignText className={props.className9}>{'1'}</DesignText>
                    </DesignNode>
                    <DesignText className={props.className10}>{'SNS 선택'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className11} data-name="Text" />
                  <DesignNode className={props.className12} data-name="Button">
                    <DesignNode className={props.className13} data-name="Text">
                      <DesignText className={props.className14}>{'2'}</DesignText>
                    </DesignNode>
                    <DesignText className={props.className15}>{'홍보 형식'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className16} data-name="Text" />
                  <DesignNode className={props.className17} data-name="Button">
                    <DesignNode className={props.className18} data-name="Text">
                      <DesignText className={props.className19}>{'3'}</DesignText>
                    </DesignNode>
                    <DesignText className={props.className20}>{'구성·분량'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className21} data-name="Text" />
                  <DesignNode className={props.className22} data-name="Button">
                    <DesignNode className={props.className23} data-name="Text">
                      <DesignText className={props.className24}>{'4'}</DesignText>
                    </DesignNode>
                    <DesignText className={props.className25}>{'결과 확인'}</DesignText>
                  </DesignNode>
                </DesignNode>
                <DesignNode className={props.className26} data-name="Container">
                  <DesignText className={props.className27}>{'홍보 콘텐츠 만들기'}</DesignText>
                </DesignNode>
                <DesignNode className={props.className28} data-name="Heading 1">
                  <DesignText className={props.className29}>
                    {'어디에서 브랜드를 알릴까요?'}
                  </DesignText>
                </DesignNode>
                <DesignNode className={props.className30} data-name="Paragraph">
                  <DesignText className={props.className31}>
                    {'고객을 만날 채널을 선택하세요. 선택한 채널에 맞춰 콘텐츠를 준비해요.'}
                  </DesignText>
                </DesignNode>
                <DesignNode className={props.className32} data-name="Container:margin">
                  <DesignNode className={props.className33} data-name={props.name2}>
                    {props.showcontent3 ? (
                      <DesignNode className="ax-4a56069f4f" data-name="Radio Button">
                        <DesignNode className="ax-73fedb46a4" data-name="Text">
                          <DesignText className="ax-5f85d69d12">{'◎'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-b0c162094f" data-name="Bold Text:margin">
                          <DesignNode className="ax-b206caf767" data-name="Bold Text">
                            <DesignText className="ax-fbd390ee43">{'인스타그램 '}</DesignText>
                            <DesignNode className="ax-4160484f5f" data-name="Text">
                              <DesignText className="ax-0dcabf3e15">{'추천'}</DesignText>
                            </DesignNode>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-4a4b8b7790" data-name="Small">
                          <DesignText className="ax-207487c540">
                            {'사진과 짧은 이야기로 제품의 분위기를 전할 때'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-7a88847578" data-name="Text" />
                      </DesignNode>
                    ) : null}
                    {props.showcontent4 ? (
                      <DesignNode className="ax-d6dc9bb2b5" data-name="Radio Button">
                        <DesignNode className="ax-73fedb46a4" data-name="Text">
                          <DesignText className="ax-5f85d69d12">{'▷'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-c3e9209ef1" data-name="Bold Text">
                          <DesignText className="ax-e4afa5bf08">{'유튜브 '}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-4a4b8b7790" data-name="Small">
                          <DesignText className="ax-207487c540">
                            {'영상으로 향의 이야기와 사용 장면을 보여줄 때'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-7a88847578" data-name="Text" />
                      </DesignNode>
                    ) : null}
                    {props.showcontent5 ? (
                      <DesignNode className="ax-4d0aaca4e9" data-name="Radio Button">
                        <DesignNode className="ax-73fedb46a4" data-name="Text">
                          <DesignText className="ax-5f85d69d12">{'♪'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-c3e9209ef1" data-name="Bold Text">
                          <DesignText className="ax-e4afa5bf08">{'틱톡 '}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-4a4b8b7790" data-name="Small">
                          <DesignText className="ax-207487c540">
                            {'짧고 감각적인 영상으로 첫 관심을 모을 때'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-7a88847578" data-name="Text" />
                      </DesignNode>
                    ) : null}
                    {props.showcontent6 ? (
                      <DesignNode className="ax-d11680611e" data-name="Radio Button">
                        <DesignNode className="ax-73fedb46a4" data-name="Text">
                          <DesignText className="ax-5f85d69d12">{'N'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-c3e9209ef1" data-name="Bold Text">
                          <DesignText className="ax-6228524b64">{'네이버 블로그 '}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-4a4b8b7790" data-name="Small">
                          <DesignText className="ax-207487c540">
                            {'검색하는 고객에게 자세한 제품 정보를 전할 때'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-24ac1e3250" data-name="Text">
                          <DesignNode className="ax-e6d3ea0f04" data-name="Text" />
                        </DesignNode>
                      </DesignNode>
                    ) : null}
                    {props.showcontent7 ? (
                      <DesignLink className="ax-652f1ba2c7" data-name="인스타그램 선택">
                        <DesignNode className="ax-ad819baa8c" data-name="인스타그램 앱 아이콘">
                          <DesignNode className="ax-bf7ec6a852" data-name="Frame">
                            <img alt="" className="ax-511e8f31d4" src={asset0} />
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-5cca9fc469" data-name="채널 안내">
                          <DesignText className="ax-0e1a225eb0">{'인스타그램'}</DesignText>
                          <DesignNode className="ax-53017b9c78">
                            <DesignText className="ax-c5850b4a6e">
                              {'사진과 짧은 영상으로'}
                            </DesignText>
                            <DesignText className="ax-ab0faec111">
                              {'브랜드 분위기를 보여줘요'}
                            </DesignText>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-63a9162ff8" data-name="클릭한 선택 표시" />
                        <DesignNode className="ax-5bd753b613" data-name="채널 선택 · 선택됨">
                          <img alt="" className="ax-511e8f31d4" src={asset1} />
                        </DesignNode>
                      </DesignLink>
                    ) : null}
                    {props.showcontent8 ? (
                      <DesignLink className="ax-aca67a9ff5" data-name="유튜브 선택">
                        <DesignNode className="ax-e1ed5b14e5" data-name="유튜브 앱 아이콘">
                          <DesignNode className="ax-bf7ec6a852" data-name="Frame">
                            <img alt="" className="ax-511e8f31d4" src={asset2} />
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-5cca9fc469" data-name="채널 안내">
                          <DesignText className="ax-0e1a225eb0">{'유튜브'}</DesignText>
                          <DesignNode className="ax-53017b9c78">
                            <DesignText className="ax-c5850b4a6e">
                              {'영상으로 향의 이야기와'}
                            </DesignText>
                            <DesignText className="ax-ab0faec111">
                              {'사용 장면을 자세히 전해요'}
                            </DesignText>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-1175922fbd" data-name="채널 선택 · 미선택" />
                      </DesignLink>
                    ) : null}
                    {props.showcontent9 ? (
                      <DesignLink className="ax-aca67a9ff5" data-name="네이버 블로그 선택">
                        <DesignNode className="ax-327115a124" data-name="네이버 블로그 앱 아이콘">
                          <DesignNode className="ax-bf7ec6a852" data-name="Frame">
                            <img alt="" className="ax-511e8f31d4" src={asset3} />
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-5cca9fc469" data-name="채널 안내">
                          <DesignText className="ax-0e1a225eb0">{'네이버 블로그'}</DesignText>
                          <DesignNode className="ax-53017b9c78">
                            <DesignText className="ax-c5850b4a6e">{'검색하는 고객에게'}</DesignText>
                            <DesignText className="ax-ab0faec111">
                              {'상품 정보를 차근차근 전해요'}
                            </DesignText>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-1175922fbd" data-name="채널 선택 · 미선택" />
                      </DesignLink>
                    ) : null}
                  </DesignNode>
                </DesignNode>
                <DesignNode className={props.className34} data-name="Footer:margin">
                  <DesignNode className={props.className35} data-name="Footer">
                    {props.showcontent10 ? (
                      <DesignNode
                        className="ax-efce73b895"
                        data-name="Button"
                        interaction={{ type: 'previous' }}
                      >
                        <DesignNode className="ax-e4aaee9a74" data-name="Icon">
                          <img alt="" className="ax-511e8f31d4" src={asset4} />
                        </DesignNode>
                        <DesignText className="ax-4dbd79047a">{'이전 단계'}</DesignText>
                      </DesignNode>
                    ) : null}
                    {props.showcontent11 ? (
                      <DesignNode
                        className="ax-191ff9b48a"
                        data-name="Button"
                        interaction={{ type: 'next' }}
                      >
                        <DesignText className="ax-d39b24ee3b">
                          {'네이버 블로그으로 계속하기'}
                        </DesignText>
                        <DesignNode className="ax-4f644675f6" data-name="Icon">
                          <img alt="" className="ax-511e8f31d4" src={asset5} />
                        </DesignNode>
                      </DesignNode>
                    ) : null}
                    {props.showcontent12 ? (
                      <DesignLink
                        className="ax-40c3ffd8cf"
                        data-name="Button"
                        interaction={{ type: 'previous' }}
                      >
                        <DesignNode className="ax-ca1e7a5cd2" data-name="Icon">
                          <DesignNode className="ax-f33bf5d145" data-name="h2d-svg-use-0">
                            <img alt="" className="ax-511e8f31d4" src={asset6} />
                          </DesignNode>
                        </DesignNode>
                        <DesignText className="ax-20f3dc09d1">{'이전 단계'}</DesignText>
                      </DesignLink>
                    ) : null}
                    {props.showcontent13 ? (
                      <DesignLink
                        className="ax-4bf190a396"
                        data-name="Button"
                        interaction={{ type: 'next' }}
                      >
                        <DesignText className="ax-8cc8098c8c">
                          {'인스타그램으로 계속하기'}
                        </DesignText>
                        <DesignNode className="ax-d2f37d18e4" data-name="Icon">
                          <DesignNode className="ax-28c5111f19" data-name="h2d-svg-use-0">
                            <img alt="" className="ax-511e8f31d4" src={asset7} />
                          </DesignNode>
                        </DesignNode>
                      </DesignLink>
                    ) : null}
                  </DesignNode>
                </DesignNode>
                <DesignNode className={props.className36} data-name="Paragraph" />
              </DesignNode>
              <DesignNode
                className={props.className37}
                data-name="Sticky placeholder – Sidebar - AX 코치 대화창"
              />
              {props.showcontent14 ? <StageProgress variant="sns_channel" /> : null}
              <AXCoachPanel variant={props.coachVariant} />
              {props.showcontent15 ? <DesignNode className="ax-a20070c339" /> : null}
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      {props.showcontent16 ? <WorkspaceSidebar /> : null}
      {props.showcontent17 ? <ProjectHeader variant="sns_channel" /> : null}
    </DesignNode>
  );
}
