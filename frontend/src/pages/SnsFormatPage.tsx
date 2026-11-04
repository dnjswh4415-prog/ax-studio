import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import asset0 from '../assets/96328795-7397-44cc-8f0a-a6017d4580e4.svg';
import asset1 from '../assets/1c6859f3-93fc-4657-8826-a297ed2d5068.svg';
import asset2 from '../assets/31ab3993-ba78-4972-a588-ee3beb120fe8.svg';
import asset3 from '../assets/2c10ec76-4114-467f-a6a6-8b9d42c73334.svg';

interface ViewProps {
  className: string;
  name: string;
  nodeId: string;
  workspaceSidebarVariant: string;
  className2: string;
  projectHeaderVariant: string;
  className3: string;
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
  showcontent: boolean;
  showcontent2: boolean;
  className26: string;
  className27: string;
  className28: string;
  className29: string;
  className30: string;
  className31: string;
  className32: string;
  className33: string;
  className34: string;
  className35: string;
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
  className47: string;
  className48: string;
  className49: string;
  className50: string;
  className51: string;
  className52: string;
  className53: string;
  className54: string;
  className55: string;
  className56: string;
  className57: string;
  className58: string;
  className59: string;
  className60: string;
  className61: string;
  className62: string;
  className63: string;
  className64: string;
  className65: string;
  className66: string;
  className67: string;
  className68: string;
  className69: string;
  className70: string;
  className71: string;
  className72: string;
  className73: string;
  className74: string;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  className75: string;
  className76: string;
  className77: string;
  coachVariant: string;
}

const baseView = {
  className: 'ax-3a6c2f16dc',
  name: 'Ax Studio - 홍보형식',

  workspaceSidebarVariant: 'sns_format_variant_a',
  projectHeaderVariant: 'sns_format_variant_a',
  className3: 'ax-286991b715',
  className4: 'ax-24cac1368d',
  className5: 'ax-06d8943cec',
  className6: 'ax-ff280447ea',
  className7: 'ax-5700f511db',
  className8: 'ax-9c79e732a0',
  className9: 'ax-5fd5a50d69',
  className10: 'ax-d3bc8aa06e',
  className11: 'ax-9c79e732a0',
  className12: 'ax-16176b9785',
  className13: 'ax-f3ffb7ba40',
  className14: 'ax-5fd5a50d69',
  className15: 'ax-95f52a6df8',
  className16: 'ax-9c79e732a0',
  className17: 'ax-74013349be',
  className18: 'ax-76812caed4',
  className19: 'ax-fae3cf4816',
  className20: 'ax-d3bc8aa06e',
  className21: 'ax-9c79e732a0',
  className22: 'ax-74013349be',
  className23: 'ax-76812caed4',
  className24: 'ax-fae3cf4816',
  className25: 'ax-80db870215',
  showcontent: true,
  showcontent2: false,
  className26: 'ax-03eb1f1372',
  className27: 'ax-f71727b3e8',
  className28: 'ax-4fa716e8f5',
  className29: 'ax-207487c540',
  className30: 'ax-13c266800d',
  className31: 'ax-5cb52e6cba',
  className32: 'ax-f1791c6cad',
  className33: 'ax-125496c3a3',
  className34: 'ax-4976d39482',
  className35: 'ax-543bde31bd',
  className36: 'ax-51c8e8db6d',
  className37: 'ax-183ac66e13',
  className38: 'ax-51c8e8db6d',
  className39: 'ax-183ac66e13',
  className40: 'ax-2c99d5580c',
  className41: 'ax-cc819fd967',
  className42: 'ax-4a4b8b7790',
  className43: 'ax-207487c540',
  className44: 'ax-db7ac27501',
  className45: 'ax-bd928d1d73',
  className46: 'ax-c444061789',
  className47: 'ax-8083492e82',
  className48: 'ax-e6d3ea0f04',
  className49: 'ax-c5c03a3034',
  className50: 'ax-50b855c70d',
  className51: 'ax-e611f1e659',
  className52: 'ax-543bde31bd',
  className53: 'ax-6da75a71bf',
  className54: 'ax-9f65439d85',
  className55: 'ax-4a4b8b7790',
  className56: 'ax-207487c540',
  className57: 'ax-db7ac27501',
  className58: 'ax-bd928d1d73',
  className59: 'ax-c444061789',
  className60: 'ax-e1df7c35b2',
  className61: 'ax-26322e00ee',
  className62: 'ax-50b855c70d',
  className63: 'ax-bbda1d03c1',
  className64: 'ax-543bde31bd',
  className65: 'ax-6da75a71bf',
  className66: 'ax-9f65439d85',
  className67: 'ax-4a4b8b7790',
  className68: 'ax-207487c540',
  className69: 'ax-db7ac27501',
  className70: 'ax-bd928d1d73',
  className71: 'ax-c444061789',
  className72: 'ax-e1df7c35b2',
  className73: 'ax-7a9bc80a3c',
  className74: 'ax-669e175ef6',
  showcontent3: true,
  showcontent4: true,
  showcontent5: false,
  showcontent6: false,
  className75: 'ax-f704f16f59',
  className76: 'ax-9b72524c87',
  className77: 'ax-46da91460b',
  coachVariant: 'sns_format_variant_a',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  sns_format: {
    ...baseView,
    className: 'ax-537577b2b0',
    name: '04-02 · sns_format / 채널별 홍보 형식',

    nodeId: '2262:4111',
    workspaceSidebarVariant: 'sns_format',
    className2: 'ax-a990490460',
    projectHeaderVariant: 'sns_format',
    className3: 'ax-0f9ccdf6f0',
    className4: 'ax-c8eb96c98b',
    className5: 'ax-9ffbb4bcef',
    className6: 'ax-8650d0fefc',
    className7: 'ax-bf3ae87194',
    className8: 'ax-75e98c03aa',
    className9: 'ax-f7690f8c45',
    className10: 'ax-34fe7853c8',
    className11: 'ax-cfb485ecd4',
    className12: 'ax-d977afa4b7',
    className13: 'ax-c73ece791e',
    className14: 'ax-22683406e7',
    className15: 'ax-528d406901',
    className16: 'ax-43b3c7db99',
    className17: 'ax-8e5731ab12',
    className18: 'ax-bfd62689d4',
    className19: 'ax-2d41e77d1b',
    className20: 'ax-872186242c',
    className21: 'ax-ff5fe82e2f',
    className22: 'ax-8e5731ab12',
    className23: 'ax-bfd62689d4',
    className24: 'ax-f14ea2b6f4',
    className25: 'ax-74059eaaa9',
    showcontent: false,
    showcontent2: true,
    className26: 'ax-0d2cd6325a',
    className27: 'ax-c284db5774',
    className28: 'ax-b7e9fad15d',
    className29: 'ax-d71c21639c',
    className30: 'ax-1f36eab3c4',
    className31: 'ax-78b50d02c5',
    className32: 'ax-0c57adc155',
    className33: 'ax-7a469968d7',
    className34: 'ax-88905ebc03',
    className35: 'ax-535d4c8fad',
    className36: 'ax-10b649e441',
    className37: 'ax-0a10ceb107',
    className38: 'ax-38b2a40382',
    className39: 'ax-0a10ceb107',
    className40: 'ax-9a23e82ccc',
    className41: 'ax-119e9bcd64',
    className42: 'ax-4cd16bf2cd',
    className43: 'ax-2f45a9a8c2',
    className44: 'ax-6b3c04b5ba',
    className45: 'ax-02795ae0ce',
    className46: 'ax-a57baebb56',
    className47: 'ax-9b3a5ed243',
    className48: 'ax-4c02232ea2',
    className49: 'ax-a103ea73b8',
    className50: 'ax-550068cf68',
    className51: 'ax-cb7d9ba15a',
    className52: 'ax-d9e3723d71',
    className53: 'ax-299004e5ef',
    className54: 'ax-b154a8845c',
    className55: 'ax-0e8580765d',
    className56: 'ax-2f45a9a8c2',
    className57: 'ax-6dfe94fb48',
    className58: 'ax-8ce7158e3b',
    className59: 'ax-a57baebb56',
    className60: 'ax-f4872b2492',
    className61: 'ax-b2ca1369cb',
    className62: 'ax-550068cf68',
    className63: 'ax-f19f0491a1',
    className64: 'ax-8fdcee750c',
    className65: 'ax-299004e5ef',
    className66: 'ax-b154a8845c',
    className67: 'ax-0e8580765d',
    className68: 'ax-2f45a9a8c2',
    className69: 'ax-6dfe94fb48',
    className70: 'ax-8ce7158e3b',
    className71: 'ax-a57baebb56',
    className72: 'ax-f4872b2492',
    className73: 'ax-25b77078c5',
    className74: 'ax-9865b57f97',
    showcontent3: false,
    showcontent4: false,
    showcontent5: true,
    showcontent6: true,
    className75: 'ax-e7c6e490e7',
    className76: 'ax-fb3cf71b2f',
    className77: 'ax-01e68526a8',
    coachVariant: 'sns_format',
  },
  sns_format_variant_a: { ...baseView, nodeId: '2484:397', className2: 'ax-a73c571d5e' },
  sns_format_variant_b: { ...baseView, nodeId: '2488:686', className2: 'ax-6d268199cb' },
};

export type SnsFormatPageState = 'sns_format' | 'sns_format_variant_a' | 'sns_format_variant_b';

/** One page; exported design snapshots are represented as view states. */
export default function SnsFormatPage({ variant = 'sns_format' }: { variant?: string }) {
  const props = views[variant] || views['sns_format'];
  return (
    <DesignNode className={props.className} data-name={props.name} data-node-id={props.nodeId}>
      <WorkspaceSidebar variant={props.workspaceSidebarVariant} />
      <DesignNode className={props.className2} data-name="Container">
        <ProjectHeader variant={props.projectHeaderVariant} />
        <DesignNode className={props.className3} data-name="Container">
          <DesignNode className={props.className4} data-name="Main Content">
            <DesignNode className={props.className5} data-name="Container">
              <DesignNode className={props.className6} data-name="Text">
                <DesignText className={props.className7}>{'✓'}</DesignText>
              </DesignNode>
              <DesignNode className={props.className8} data-name="Button">
                <DesignText className={props.className9}>{'SNS 선택'}</DesignText>
              </DesignNode>
              <DesignNode className={props.className10} data-name="Text" />
              <DesignNode className={props.className11} data-name="Button">
                <DesignNode className={props.className12} data-name="Text">
                  <DesignText className={props.className13}>{'2'}</DesignText>
                </DesignNode>
                <DesignText className={props.className14}>{'홍보 형식'}</DesignText>
              </DesignNode>
              <DesignNode className={props.className15} data-name="Text" />
              <DesignNode className={props.className16} data-name="Button">
                <DesignNode className={props.className17} data-name="Text">
                  <DesignText className={props.className18}>{'3'}</DesignText>
                </DesignNode>
                <DesignText className={props.className19}>{'구성·분량'}</DesignText>
              </DesignNode>
              <DesignNode className={props.className20} data-name="Text" />
              <DesignNode className={props.className21} data-name="Button">
                <DesignNode className={props.className22} data-name="Text">
                  <DesignText className={props.className23}>{'4'}</DesignText>
                </DesignNode>
                <DesignText className={props.className24}>{'결과 확인'}</DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className25} data-name="Container">
              {props.showcontent ? (
                <DesignText className="ax-2a66534fad">{'네이버 블로그'}</DesignText>
              ) : null}
              {props.showcontent2 ? (
                <DesignNode className="ax-cc90ce08cd">
                  <DesignText className="ax-c01aebd986">{'네이버 블로그'}</DesignText>
                </DesignNode>
              ) : null}
            </DesignNode>
            <DesignNode className={props.className26} data-name="Heading 1">
              <DesignText className={props.className27}>
                {'어떤 방식으로 이야기를 전할까요?'}
              </DesignText>
            </DesignNode>
            <DesignNode className={props.className28} data-name="Paragraph">
              <DesignText className={props.className29}>
                {'전하고 싶은 이야기와 준비한 자료에 맞는 형식을 선택하세요.'}
              </DesignText>
            </DesignNode>
            <DesignNode className={props.className30} data-name="Container:margin">
              <DesignNode className={props.className31} data-name="홍보 형식">
                <DesignNode className={props.className32} data-name="Radio Button">
                  <DesignNode className={props.className33} data-name="Container">
                    <DesignNode className={props.className34} data-name="Italic Text">
                      <DesignText className={props.className35}>{'01'}</DesignText>
                    </DesignNode>
                    <DesignNode className={props.className36} data-name="Italic Text">
                      <DesignText className={props.className37}>{'02'}</DesignText>
                    </DesignNode>
                    <DesignNode className={props.className38} data-name="Italic Text">
                      <DesignText className={props.className39}>{'03'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className40} data-name="Bold Text">
                    <DesignText className={props.className41}>{'제품 소개 글'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className42} data-name="Small">
                    <DesignText className={props.className43}>
                      {'브랜드와 제품을 차근차근 소개해요.'}
                    </DesignText>
                  </DesignNode>
                  <DesignNode className={props.className44} data-name="Text:margin">
                    <DesignNode className={props.className45} data-name="Text">
                      <DesignText className={props.className46}>
                        {'사진 · 브랜드 소개 활용'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className47} data-name="Text">
                    <DesignNode className={props.className48} data-name="Text" />
                  </DesignNode>
                </DesignNode>
                <DesignNode className={props.className49} data-name="Radio Button">
                  <DesignNode className={props.className50} data-name="Container">
                    <DesignNode className={props.className51} data-name="Italic Text">
                      <DesignText className={props.className52}>{'▷'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className53} data-name="Bold Text">
                    <DesignText className={props.className54}>{'브랜드 이야기'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className55} data-name="Small">
                    <DesignText className={props.className56}>
                      {'짧은 장면과 소리로 인상을 전해요.'}
                    </DesignText>
                  </DesignNode>
                  <DesignNode className={props.className57} data-name="Text:margin">
                    <DesignNode className={props.className58} data-name="Text">
                      <DesignText className={props.className59}>{'영상 자료 활용'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className60} data-name="Text" />
                </DesignNode>
                <DesignNode className={props.className61} data-name="Radio Button">
                  <DesignNode className={props.className62} data-name="Container">
                    <DesignNode className={props.className63} data-name="Italic Text">
                      <DesignText className={props.className64}>{'Q & A'}</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className65} data-name="Bold Text">
                    <DesignText className={props.className66}>{'사용 가이드'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className67} data-name="Small">
                    <DesignText className={props.className68}>
                      {'가벼운 질문으로 고객과 소통해요.'}
                    </DesignText>
                  </DesignNode>
                  <DesignNode className={props.className69} data-name="Text:margin">
                    <DesignNode className={props.className70} data-name="Text">
                      <DesignText className={props.className71}>
                        {'사진 · 짧은 질문 활용'}
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className={props.className72} data-name="Text" />
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className73} data-name="Footer:margin">
              <DesignNode className={props.className74} data-name="Footer">
                {props.showcontent3 ? (
                  <DesignNode
                    className="ax-efce73b895"
                    data-name="Button"
                    interaction={{ type: 'previous' }}
                  >
                    <DesignNode className="ax-e4aaee9a74" data-name="Icon">
                      <img alt="" className="ax-511e8f31d4" src={asset0} />
                    </DesignNode>
                    <DesignText className="ax-4dbd79047a">{'이전 단계'}</DesignText>
                  </DesignNode>
                ) : null}
                {props.showcontent4 ? (
                  <DesignNode
                    className="ax-191ff9b48a"
                    data-name="Button"
                    interaction={{ type: 'next' }}
                  >
                    <DesignText className="ax-d39b24ee3b">{'제품 소개 글로 계속하기'}</DesignText>
                    <DesignNode className="ax-4f644675f6" data-name="Icon">
                      <img alt="" className="ax-511e8f31d4" src={asset1} />
                    </DesignNode>
                  </DesignNode>
                ) : null}
                {props.showcontent5 ? (
                  <DesignLink
                    className="ax-40c3ffd8cf"
                    data-name="Button"
                    interaction={{ type: 'previous' }}
                  >
                    <DesignNode className="ax-ca1e7a5cd2" data-name="Icon">
                      <DesignNode className="ax-f33bf5d145" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset2} />
                      </DesignNode>
                    </DesignNode>
                    <DesignText className="ax-20f3dc09d1">{'이전 단계'}</DesignText>
                  </DesignLink>
                ) : null}
                {props.showcontent6 ? (
                  <DesignLink
                    className="ax-4fc0ea3181"
                    data-name="Button"
                    interaction={{ type: 'next' }}
                  >
                    <DesignText className="ax-cc208b1179">{'제품 소개 글로 계속하기'}</DesignText>
                    <DesignNode className="ax-e8ef9bba96" data-name="Icon">
                      <DesignNode className="ax-28c5111f19" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset3} />
                      </DesignNode>
                    </DesignNode>
                  </DesignLink>
                ) : null}
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className75} data-name="Paragraph">
              <DesignText className={props.className76}>
                {'UI 수정 시안 · 선택과 미리보기를 체험할 수 있어요.'}
              </DesignText>
            </DesignNode>
          </DesignNode>
          <DesignNode
            className={props.className77}
            data-name="Sticky placeholder – Sidebar - AX 코치 대화창"
          />
          <AXCoachPanel variant={props.coachVariant} />
          <StageProgress variant="sns_channel" />
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
