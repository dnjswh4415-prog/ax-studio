import { useContext } from 'react';
import { StudioContext } from '../interaction';
import { checkSession, logoutSession } from '../sessionGuard';
import perfumePhoto from '../assets/4254593b-eddc-4eaf-9f47-7bd1cb29df46.png';
import landingHero from '../assets/ax-home-hero-photo.png';
import '../landing-page.css';

/**
 * Figma '06 · 주요화면 다듬기 / 서비스 소개 · 로그인 전 (고도화)'.
 * Public marketing landing: no project or auth API is called until users choose login/signup.
 * CTA navigation reuses existing auth routes. Authenticated visitors can open Home.
 */
export default function LandingPage() {
  const studio = useContext(StudioContext);
  const signedIn = checkSession();
  const go = (screen: 'login' | 'signup' | 'home') => studio?.navigate(screen);
  const begin = () => go(signedIn ? 'home' : 'signup');
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="ax-landing" data-name="서비스 소개 · 로그인 전 (고도화)" data-node-id="2896:1605">
      <div className="ax-landing-scroll">
        <section className="ax-landing-hero" id="ax-landing-top" aria-label="AX Studio 서비스 소개">
          <img className="ax-landing-hero-photo" src={landingHero} alt="창작자의 작품과 작업 공간" />
          <div className="ax-landing-hero-shade" />
          <nav className="ax-landing-nav" aria-label="소개 페이지 메뉴">
            <button type="button" className="ax-landing-brand" onClick={() => scrollTo('ax-landing-top')}
              aria-label="AX Studio 페이지 맨 위로">
              <img className="ax-studio-icon" src="/favicon.svg?v=32" width={32} height={32} alt=""/>
              <img className="ax-studio-wordmark" src="/ax-studio.svg" width={122} height={22} alt="AX Studio"/>
            </button>
            <div className="ax-landing-nav-links">
              <button type="button" onClick={() => scrollTo('ax-landing-features')}>주요 기능</button>
              <button type="button" onClick={() => scrollTo('ax-landing-coach')}>AX 코치</button>
              <button type="button" onClick={() => scrollTo('ax-landing-guide')}>시작 가이드</button>
            </div>
            <div className="ax-landing-account">
              <button type="button" className="ax-landing-login" onClick={() => go(signedIn ? 'home' : 'login')}>
                {signedIn ? '내 작업 공간' : '로그인'}
              </button>
              <button type="button" className="ax-landing-signup" onClick={begin}>
                {signedIn ? '프로젝트 이어가기' : '무료로 시작하기'}
              </button>
              {signedIn && <button type="button" className="ax-landing-logout" onClick={logoutSession}>로그아웃</button>}
            </div>
          </nav>
          <div className="ax-landing-hero-main">
            <div className="ax-landing-hero-copy">
              <span className="ax-landing-eyebrow"><i /> 1인 창작자를 위한 첫 온라인 판매 준비</span>
              <h1>만들었다면,<span>이제 팔아 볼 차례</span></h1>
              <p>향수, 도자기, 일러스트 굿즈까지. 가격 정하기부터 홍보, 배송 준비까지
                <span>AX 코치가 처음부터 같이 해요.</span></p>
              <div className="ax-landing-hero-buttons">
                <button type="button" className="ax-landing-main-btn" onClick={begin}>
                  {signedIn ? '작업 이어가기' : '무료로 시작하기'} <span aria-hidden="true">→</span>
                </button>
                <button type="button" className="ax-landing-outline-btn" onClick={() => scrollTo('ax-landing-features')}>어떻게 돕는지 보기</button>
              </div>
              <div className="ax-landing-hero-chips"><small>지금 첫 판매를 준비하는 작품</small>
                {['향수','도자기','일러스트 굿즈','가죽 소품'].map(item=><span key={item}>{item}</span>)}
              </div>
            </div>
            <aside className="ax-landing-hero-mocks" aria-label="AX Studio 기능 예시">
              <div className="ax-landing-profit-float">
                <img className="ax-landing-product-photo" src={perfumePhoto} alt="예상 손익 예시 상품인 향수"/>
                <small>시그니처 향수 예상 손익</small>
                <strong>+424,000원</strong><div className="ax-landing-profit-track"><span /></div>
                <small>62개부터 남아요 · 예상 판매 80개</small>
              </div>
              <div className="ax-landing-coach-float"><b><span>AX</span> AX 코치</b>
                <p>사진 5장으로 첫 게시물을 준비해 볼까요? 소개 문구는 제가 먼저 써 드릴게요.</p>
                <div><span>구성안 만들기</span><span>다른 방법 보기</span></div>
              </div>
            </aside>
          </div>
        </section>

        <section className="ax-landing-social" aria-label="창작자들의 작업 사례">
          <p>지금도 많은 창작자가 첫 판매를 준비하고 있어요</p>
          <div className="ax-landing-marquee">
            <div className="ax-landing-marquee-track">
              {[...Array(2)].flatMap((_,j)=>[
                ['도자기','가격 정하는 중'],['일러스트 굿즈','첫 게시물 준비 완료'],
                ['가죽 소품','출고 준비 중'],['캔들','홍보 영상 만드는 중'],['키링','첫 주문 3건'],
              ].map(([name,state])=><div className="ax-landing-mini-project" key={j+'-'+name}>
                <strong>{name}</strong><small>{state}</small>
              </div>))}
            </div>
          </div>
        </section>

        <section className="ax-landing-features" id="ax-landing-features">
          <div className="ax-landing-section-head"><span>AX STUDIO가 하는 일</span>
            <h2>첫 판매에 필요한 세 가지,<br/>순서대로 같이 준비해요</h2></div>
          <div className="ax-landing-feature-list">
            <article className="ax-landing-feature">
              <div className="ax-landing-feature-copy">
                <span className="ax-landing-feature-number"><b>01</b> 얼마에 팔지</span>
                <h3>몇 개를 팔아야 남는지,<br/>먼저 알려 드려요</h3>
                <p>원가와 판매 가격만 넣으면 예상 손익과 손익분기가 바로 계산돼요. 수량을 바꿔 보며 가장 편한 계획을 골라 보세요.</p>
                <ul><li>원가·배송비·수수료를 한 번에 계산</li><li>손해가 나는 계획이면 미리 알려 드려요</li></ul>
              </div>
              <div className="ax-landing-feature-demo ax-landing-demo-pricing">
                <div className="ax-landing-demo-profit"><small>예상 손익 · 예시</small><strong>+424,000원</strong>
                  <div className="ax-landing-bar"><i /></div><span>62개부터 남아요 · 예상 판매 80개</span></div>
                <div className="ax-landing-demo-stats">
                  <div><small>예상 매출</small><strong>2,160,000원</strong></div>
                  <div><small>총 지출</small><strong>1,736,000원</strong></div>
                </div>
              </div>
            </article>
            <article className="ax-landing-feature">
              <div className="ax-landing-feature-copy">
                <span className="ax-landing-feature-number"><b>02</b> 어떻게 알릴지</span>
                <h3>홍보 문구와 유튜브 영상,<br/>준비하고 게시해요</h3>
                <p>프로젝트 정보로 영상 구성안과 제목·설명을 만들고, 연결한 유튜브 채널에 바로 게시할 수 있어요. 영상이 없으면 구성안부터 함께 만들어요.</p>
                <ul><li>브랜드와 상품 정보를 홍보 콘텐츠에 반영</li><li>AI가 유튜브 제목·설명 초안을 제안</li></ul>
              </div>
              <div className="ax-landing-feature-demo ax-landing-demo-social">
                <div className="ax-landing-social-preview"><div className="ax-landing-social-art"><span>BRAND STORY</span><strong>작은 쉼을 담은 향</strong></div>
                  <div className="ax-landing-social-preview-foot"><b>gyeolon_scent</b><p>작은 쉼을 담은 향, 결온 시그니처</p></div></div>
                <div className="ax-landing-posted">✓ 유튜브 영상 구성안<br/><small>5장면 · 약 2분 (구성 예시)</small></div>
              </div>
            </article>
            <article className="ax-landing-feature">
              <div className="ax-landing-feature-copy">
                <span className="ax-landing-feature-number"><b>03</b> 언제 보낼지</span>
                <h3>제작부터 출고일까지,<br/>한눈에 정리해요</h3>
                <p>하루에 만들 수 있는 양만 알려 주세요. 제작 기간과 출고 예정일을 계산하고, 판매 계획의 수량과 배송비도 이어 받아요.</p>
                <ul><li>제작 수량·일정·출고일 자동 계산</li><li>판매 계획의 숫자를 다시 입력하지 않아도 돼요</li></ul>
              </div>
              <div className="ax-landing-feature-demo ax-landing-demo-shipping">
                <div className="ax-landing-date-title"><strong>1월 15일</strong><span>출고 예정 · 예시</span></div>
                <div className="ax-landing-timeline"><span>제작 24일</span><span>출고 준비 7일</span></div>
                <div className="ax-landing-dates"><span>12월 15일<br/><small>제작 시작</small></span><span>1월 8일<br/><small>제작 완료</small></span><span>1월 15일<br/><small>출고</small></span></div>
                <div className="ax-landing-demo-stats"><div><small>제작 수량</small><strong>100개</strong></div><div><small>판매 가능</small><strong>95개</strong></div><div><small>건당 배송비</small><strong>3,000원</strong></div></div>
              </div>
            </article>
          </div>
        </section>

        <section className="ax-landing-coach-section" id="ax-landing-coach">
          <div className="ax-landing-coach-copy"><span>AX 코치</span>
            <h2>막히는 순간엔,<br/>AX 코치에게 물어보세요</h2>
            <p>가격, 문구, 일정처럼 혼자 정하기 어려운 순간마다 지금 보고 있는 화면을 이해하고, 바로 다음 할 일을 알려 줘요.</p>
            <ul><li>지금 단계에 맞는 질문을 먼저 추천해요</li><li>고른 답을 작업 화면에 반영할 수 있어요</li><li>영상 제작처럼 큰 작업도 대화로 이어 가요</li></ul></div>
          <div className="ax-landing-chat-mock"><div><b>AX 코치</b><small>판매 계획 · 판매 정보 입력</small></div>
            <p className="ax-landing-question">가격을 얼마로 해야 할지 모르겠어요</p>
            <p className="ax-landing-answer">원가 12,000원 기준으로 24,000원에 80개를 팔면 약 42만 원이 남아요. 다른 가격도 비교해 볼까요?</p>
            <div><span>20,000원이면?</span><span>28,000원이면?</span></div><p className="ax-landing-question">28,000원이면요?</p>
            <small>※ 시연용 대화 예시이며 실제 AI 응답은 프로젝트 데이터에 따라 달라집니다.</small>
          </div>
        </section>

        <section className="ax-landing-guide" id="ax-landing-guide">
          <div className="ax-landing-section-head"><span>시작 가이드</span><h2>시작은 이렇게 간단해요</h2></div>
          <div className="ax-landing-guide-grid">
            <article><b>01</b><h3>만든 것을 알려 주세요</h3><p>작품 이름과 사진, 대략의 원가만 있으면 시작할 수 있어요.</p></article>
            <article><b>02</b><h3>AX 코치와 하나씩 준비해요</h3><p>판매 계획, 홍보 콘텐츠, 제작·배송까지 순서대로 안내해요.</p></article>
            <article><b>03</b><h3>첫 주문을 준비해요</h3><p>준비한 홍보 콘텐츠를 게시하고 고객을 만날 준비를 해요.</p></article>
          </div>
        </section>

        <section className="ax-landing-bottom-cta">
          <h2>첫 주문, 생각보다 가까워요</h2>
          <p>가입하고 바로 첫 프로젝트를 만들어 보세요.</p>
          <button type="button" className="ax-landing-main-btn" onClick={begin}>
            {signedIn ? '내 프로젝트로 이동' : '무료로 시작하기'} →
          </button>
        </section>
        <footer className="ax-landing-footer">
          <div><strong><span>AX</span> AX Studio</strong><small>1인 창작자를 위한 첫 온라인 판매 준비 · © 2026 AX Studio</small></div>
          <div>
            <button type="button" onClick={()=>studio?.notice('이용약관 페이지는 준비 중입니다.')}>이용약관</button>
            <button type="button" onClick={()=>studio?.notice('개인정보처리방침 페이지는 준비 중입니다.')}>개인정보처리방침</button>
            <button type="button" onClick={()=>studio?.notice('문의하기 기능은 준비 중입니다.')}>문의하기</button>
          </div>
        </footer>
      </div>
    </div>
  );
}
