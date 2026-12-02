import { useContext } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import instagramIcon from '../assets/73f5fc55-788d-447b-bb27-60a62f24d935.svg';
import youtubeIcon from '../assets/d080782b-a811-4ecb-8efa-b0c258193ccd.svg';
import '../youtube-sns.css';

/** 5단계 채널 선택 및 프로젝트별 Instagram 계정 연결. */
export default function SnsChannelPage() {
  const studio = useContext(StudioContext);
  const selected = studio?.values.snsChannel === '유튜브';
  const instagramSelected = studio?.values.snsChannel === '인스타그램';
  const goToYouTube = () => studio?.navigate('sns_youtube', { snsChannel: '유튜브' });

  return (
    <DesignNode className="ax-c617493620" data-name="5단계 · 홍보 및 SNS / 채널 선택">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <section className="ax-yt-screen ax-yt-channel">
              <header className="ax-yt-heading">
                <span>홍보 및 SNS · 채널 선택</span>
                <h1>어디에서 브랜드를 알릴까요?</h1>
                <p>홍보할 채널을 선택하고 프로젝트에 사용할 계정을 연결해 주세요.</p>
              </header>
              <div className="ax-yt-channel-cards">
                <button type="button" className={'ax-yt-channel-card' + (instagramSelected ? ' selected' : '')}
                  aria-pressed={instagramSelected} onClick={() => studio?.setValue('snsChannel','인스타그램')}>
                  <div className="ax-yt-platform-icon ax-yt-platform-icon--instagram"><img src={instagramIcon} alt="" /></div>
                  <div><h2>인스타그램</h2><p>사진과 짧은 영상으로 브랜드의 분위기를 전해요.</p></div>
                  <span className="ax-yt-check">{instagramSelected ? '✓' : '+'}</span>
                </button>
                <button type="button" className={'ax-yt-channel-card' + (selected ? ' selected' : '')}
                  aria-pressed={selected} onClick={() => studio?.setValue('snsChannel','유튜브')}>
                  <span className="ax-yt-platform-icon ax-yt-platform-icon--youtube"><img src={youtubeIcon} alt="" /></span>
                  <span><strong>유튜브</strong><small>영상으로 상품의 이야기와 사용 장면을 자세히 전해요.</small></span>
                  <span className="ax-yt-check">{selected ? '✓' : '+'}</span>
                </button>
              </div>
              <div className="ax-yt-help-card">
                <strong>{instagramSelected ? '인스타그램을 선택하면' : '유튜브를 선택하면'}</strong>
                <p>{instagramSelected ? '계정을 연결하거나, 사진과 문구로 카드 콘텐츠를 준비해 직접 게시할 수 있어요.' : '내 채널 연결부터 영상 구성안 작성, 썸네일 선택, 제목과 설명 준비, 영상 게시까지 이어갈 수 있어요.'}</p>
              </div>
              <footer className="ax-yt-actions">
                <button type="button" className="ax-yt-ghost" onClick={()=>studio?.navigate('shipping')}>← 이전 단계</button>
                <button type="button" className="ax-yt-primary" disabled={!selected&&!instagramSelected} onClick={instagramSelected?()=>studio?.navigate('sns_instagram',{snsChannel:'인스타그램'}):goToYouTube}>{instagramSelected?'인스타그램':'유튜브'}으로 계속하기 →</button>
              </footer>
            </section>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="sns_channel" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="sns_channel" />
    </DesignNode>
  );
}
