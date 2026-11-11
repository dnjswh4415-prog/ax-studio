import { useContext } from 'react';
import {
  DesignNode,
  DesignLink,
  DesignText,
  StudioContext,
} from '../interaction';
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
import './sns-channel-selection.css';

export type SnsChannelPageState = 'sns_channel' | 'sns_channel_variant';
type SnsChannel = '인스타그램' | '유튜브' | '네이버 블로그' | '틱톡';

const layouts = {
  sns_channel: {
    outer: 'ax-0fbe10d742', shell: 'ax-2d51a03bb3', workspace: 'ax-a990490460',
    content: 'ax-0f9ccdf6f0', main: 'ax-cdd26ade00', progress: 'ax-9ffbb4bcef',
    badgeWrap: 'ax-74059eaaa9', badgeText: 'ax-6e87795a6e', heading: 'ax-0d2cd6325a',
    headingText: 'ax-c284db5774', intro: 'ax-b7e9fad15d', introText: 'ax-d71c21639c',
    cardsMargin: 'ax-77853dcfa0', cards: 'ax-2d20f83134',
    footerMargin: 'ax-f66b2188be', footer: 'ax-9865b57f97',
    spacer: 'ax-ff00bc3641', placeholder: 'ax-01e68526a8',
  },
  sns_channel_variant: {
    outer: 'ax-63b2c4d76e', shell: 'ax-1fff2da026', workspace: 'ax-601cba69fb',
    content: 'ax-b8f29f53ed', main: 'ax-838ea3a5d5', progress: 'ax-06d8943cec',
    badgeWrap: 'ax-80db870215', badgeText: 'ax-2a66534fad', heading: 'ax-03eb1f1372',
    headingText: 'ax-f71727b3e8', intro: 'ax-4fa716e8f5', introText: 'ax-207487c540',
    cardsMargin: 'ax-13c266800d', cards: 'ax-38cbb33f63',
    footerMargin: 'ax-7a9bc80a3c', footer: 'ax-669e175ef6',
    spacer: 'ax-f704f16f59', placeholder: 'ax-46da91460b',
  },
} as const;

/** 기존 Figma의 SNS 두 화면을 유지하면서 선택만 실제 React 상태와 연동 */
export default function SnsChannelPage({ variant = 'sns_channel' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const isVariant = variant === 'sns_channel_variant';
  const v = isVariant ? layouts.sns_channel_variant : layouts.sns_channel;
  const selected = String(studio?.values.snsChannel ?? '').trim();

  const select = (channel: SnsChannel) => studio?.setValue('snsChannel', channel);
  const next = () => {
    if (!selected) {
      studio?.notice('SNS 채널을 먼저 선택해주세요.');
      return;
    }
    studio?.navigate('sns_format');
  };
  const label = selected ? `${selected}${selected === '인스타그램' ? '으로' : '으로'} 계속하기` : 'SNS 채널을 선택해주세요';

  return (
    <DesignNode className="ax-2f36e5517a" data-name={isVariant ? 'Ax Studio - SNS선택' : '04-01 · sns_channel / SNS 선택'}>
      <DesignNode className={v.outer}>
        <DesignNode className={v.shell}>
          {isVariant ? <WorkspaceSidebar variant="sns_channel_variant" /> : null}
          <DesignNode className={v.workspace} data-name="Container">
            {isVariant ? <ProjectHeader variant="sns_channel_variant" /> : null}
            <DesignNode className={v.content} data-name="Container">
              <DesignNode className={v.main} data-name="Main Content">
                {isVariant ? (
                  <DesignNode className={v.progress} data-name="Container">
                    {(['SNS 선택', '홍보 형식', '구성·분량', '결과 확인'] as const).map((step, index) => (
                      <DesignNode key={step} className={index === 0 ? 'ax-9c79e732a0' : 'ax-d3bc8aa06e'} data-name="Button">
                        <DesignText>{index + 1} {step}</DesignText>
                      </DesignNode>
                    ))}
                  </DesignNode>
                ) : (
                  <DesignNode className={v.progress} data-name="Container">
                    <DesignNode className="ax-e2ddcfe95b" data-name="Button"><DesignNode className="ax-064a3357fc" data-name="Text"><DesignText className="ax-7f0b2f203b">1</DesignText></DesignNode><DesignText className="ax-82ce858640">SNS 선택</DesignText></DesignNode>
                    <DesignNode className="ax-ee685449e6" data-name="Text" />
                    <DesignNode className="ax-00ce064a2f" data-name="Button"><DesignNode className="ax-8e5731ab12" data-name="Text"><DesignText className="ax-bfd62689d4">2</DesignText></DesignNode><DesignText className="ax-f14ea2b6f4">홍보 형식</DesignText></DesignNode>
                    <DesignNode className="ax-528d406901" data-name="Text" />
                    <DesignNode className="ax-43b3c7db99" data-name="Button"><DesignNode className="ax-8e5731ab12" data-name="Text"><DesignText className="ax-bfd62689d4">3</DesignText></DesignNode><DesignText className="ax-2d41e77d1b">구성·분량</DesignText></DesignNode>
                    <DesignNode className="ax-872186242c" data-name="Text" />
                    <DesignNode className="ax-ff5fe82e2f" data-name="Button"><DesignNode className="ax-8e5731ab12" data-name="Text"><DesignText className="ax-bfd62689d4">4</DesignText></DesignNode><DesignText className="ax-f14ea2b6f4">결과 확인</DesignText></DesignNode>
                  </DesignNode>
                )}
                <DesignNode className={v.badgeWrap} data-name="Container"><DesignText className={v.badgeText}>홍보 콘텐츠 만들기</DesignText></DesignNode>
                <DesignNode className={v.heading} data-name="Heading 1"><DesignText className={v.headingText}>어디에서 브랜드를 알릴까요?</DesignText></DesignNode>
                <DesignNode className={v.intro} data-name="Paragraph"><DesignText className={v.introText}>고객을 만날 채널을 선택하세요. 선택한 채널에 맞춰 콘텐츠를 준비해요.</DesignText></DesignNode>
                <DesignNode className={v.cardsMargin} data-name="Container:margin">
                  <DesignNode className={v.cards} data-name={isVariant ? 'SNS 선택' : 'SNS 선택 · 세로 3개'}>
                    {isVariant ? (
                      <>
                        {([
                          { name: '인스타그램', icon: '◎', desc: '사진과 짧은 이야기로 제품의 분위기를 전할 때', cls: 'ax-4a56069f4f' },
                          { name: '유튜브', icon: '▷', desc: '영상으로 사용 장면을 자세히 보여줄 때', cls: 'ax-d6dc9bb2b5' },
                          { name: '틱톡', icon: '♪', desc: '짧고 감각적인 영상으로 관심을 모을 때', cls: 'ax-4d0aaca4e9' },
                          { name: '네이버 블로그', icon: 'N', desc: '검색하는 고객에게 제품 정보를 전할 때', cls: 'ax-d11680611e' },
                        ] as const).map(({name,icon,desc,cls}) => (
                          <DesignLink key={name} className={cls} data-name={`${name} 선택`} data-sns-selected={selected === name ? 'true' : 'false'} onClick={(e) => { e.preventDefault(); select(name); }}>
                            <DesignNode className="ax-73fedb46a4" data-name="Text"><DesignText className="ax-5f85d69d12">{icon}</DesignText></DesignNode>
                            <DesignNode className="ax-c3e9209ef1" data-name="Bold Text"><DesignText className="ax-e4afa5bf08">{name}</DesignText></DesignNode>
                            <DesignNode className="ax-4a4b8b7790" data-name="Small"><DesignText className="ax-207487c540">{desc}</DesignText></DesignNode>
                          </DesignLink>
                        ))}
                      </>
                    ) : (
                      <>
                        <DesignLink className="ax-652f1ba2c7" data-name="인스타그램 선택" data-sns-selected={selected === '인스타그램' ? 'true' : 'false'} onClick={(e) => { e.preventDefault(); select('인스타그램'); }}>
                          <DesignNode className="ax-ad819baa8c" data-name="인스타그램 앱 아이콘"><DesignNode className="ax-bf7ec6a852" data-name="Frame"><img alt="" className="ax-511e8f31d4" src={asset0}/></DesignNode></DesignNode>
                          <DesignNode className="ax-5cca9fc469" data-name="채널 안내"><DesignText className="ax-0e1a225eb0">인스타그램</DesignText><DesignNode className="ax-53017b9c78"><DesignText className="ax-c5850b4a6e">사진과 짧은 영상으로</DesignText><DesignText className="ax-ab0faec111">브랜드 분위기를 보여줘요</DesignText></DesignNode></DesignNode>
                          <DesignNode className="ax-63a9162ff8" data-name="클릭한 선택 표시" />
                          <DesignNode className="ax-5bd753b613" data-name="채널 선택 · 선택됨"><img alt="" className="ax-511e8f31d4" src={asset1}/></DesignNode>
                          <DesignNode className="ax-1175922fbd ax-sns-neutral-indicator" data-name="채널 선택 · 미선택" />
                        </DesignLink>
                        <DesignLink className="ax-aca67a9ff5" data-name="유튜브 선택" data-sns-selected={selected === '유튜브' ? 'true' : 'false'} onClick={(e) => { e.preventDefault(); select('유튜브'); }}>
                          <DesignNode className="ax-e1ed5b14e5" data-name="유튜브 앱 아이콘"><DesignNode className="ax-bf7ec6a852" data-name="Frame"><img alt="" className="ax-511e8f31d4" src={asset2}/></DesignNode></DesignNode>
                          <DesignNode className="ax-5cca9fc469" data-name="채널 안내"><DesignText className="ax-0e1a225eb0">유튜브</DesignText><DesignNode className="ax-53017b9c78"><DesignText className="ax-c5850b4a6e">영상으로 향의 이야기와</DesignText><DesignText className="ax-ab0faec111">사용 장면을 자세히 전해요</DesignText></DesignNode></DesignNode>
                          <DesignNode className="ax-1175922fbd" data-name="채널 선택 · 미선택" />
                        </DesignLink>
                        <DesignLink className="ax-aca67a9ff5" data-name="네이버 블로그 선택" data-sns-selected={selected === '네이버 블로그' ? 'true' : 'false'} onClick={(e) => { e.preventDefault(); select('네이버 블로그'); }}>
                          <DesignNode className="ax-327115a124" data-name="네이버 블로그 앱 아이콘"><DesignNode className="ax-bf7ec6a852" data-name="Frame"><img alt="" className="ax-511e8f31d4" src={asset3}/></DesignNode></DesignNode>
                          <DesignNode className="ax-5cca9fc469" data-name="채널 안내"><DesignText className="ax-0e1a225eb0">네이버 블로그</DesignText><DesignNode className="ax-53017b9c78"><DesignText className="ax-c5850b4a6e">검색하는 고객에게</DesignText><DesignText className="ax-ab0faec111">상품 정보를 차근차근 전해요</DesignText></DesignNode></DesignNode>
                          <DesignNode className="ax-1175922fbd" data-name="채널 선택 · 미선택" />
                        </DesignLink>
                      </>
                    )}
                  </DesignNode>
                </DesignNode>
                <DesignNode className={v.footerMargin} data-name="Footer:margin">
                  <DesignNode className={v.footer} data-name="Footer">
                    {isVariant ? (
                      <>
                        <DesignNode className="ax-efce73b895" data-name="Button" interaction={{type:'previous'}}><DesignNode className="ax-e4aaee9a74" data-name="Icon"><img alt="" className="ax-511e8f31d4" src={asset4}/></DesignNode><DesignText className="ax-4dbd79047a">이전 단계</DesignText></DesignNode>
                        <DesignLink className="ax-191ff9b48a" data-name="SNS 다음 단계" data-sns-disabled={!selected ? 'true' : 'false'} onClick={(e)=>{e.preventDefault(); next();}}><DesignText className="ax-d39b24ee3b">{label}</DesignText><DesignNode className="ax-4f644675f6" data-name="Icon"><img alt="" className="ax-511e8f31d4" src={asset5}/></DesignNode></DesignLink>
                      </>
                    ) : (
                      <>
                        <DesignLink className="ax-40c3ffd8cf" data-name="Button" interaction={{type:'previous'}}><DesignNode className="ax-ca1e7a5cd2" data-name="Icon"><DesignNode className="ax-f33bf5d145" data-name="h2d-svg-use-0"><img alt="" className="ax-511e8f31d4" src={asset6}/></DesignNode></DesignNode><DesignText className="ax-20f3dc09d1">이전 단계</DesignText></DesignLink>
                        <DesignLink className="ax-4bf190a396" data-name="SNS 다음 단계" data-sns-disabled={!selected ? 'true' : 'false'} onClick={(e)=>{e.preventDefault(); next();}}><DesignText className="ax-8cc8098c8c">{label}</DesignText><DesignNode className="ax-d2f37d18e4" data-name="Icon"><DesignNode className="ax-28c5111f19" data-name="h2d-svg-use-0"><img alt="" className="ax-511e8f31d4" src={asset7}/></DesignNode></DesignNode></DesignLink>
                      </>

                    )}
                  </DesignNode>
                </DesignNode>
                <DesignNode className={v.spacer} data-name="Paragraph" />
              </DesignNode>
              <DesignNode className={v.placeholder} data-name="Sticky placeholder – Sidebar - AX 코치 대화창" />
              {!isVariant ? <StageProgress variant="sns_channel" /> : null}
              <AXCoachPanel variant={isVariant ? 'sns_channel_variant' : 'sns_channel'} />
              {/* 원본의 빨간 디버깅 테두리 ax-a20070c339 는 렌더링하지 않습니다. */}
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      {!isVariant ? <WorkspaceSidebar /> : null}
      {!isVariant ? <ProjectHeader variant="sns_channel" /> : null}
    </DesignNode>
  );
}
