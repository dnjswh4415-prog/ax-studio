import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type DraftStatus = 'idle' | 'saving' | 'saved' | 'error';

type Props = {
  screen: string;
  draftStatus: DraftStatus;
  onSave: () => void;
  onNavigate: (screen: string) => void;
  onSetValue: (key: string, value: string) => void;
};

/**
 * Figma export의 상단 저장 상태 문구를 공통 저장 버튼으로 교체한다.
 * 화면별 ProjectHeader를 다시 작성하지 않아 기존 디자인/레이아웃을 보존한다.
 */
export function AXHeaderSaveButton({ screen, draftStatus, onSave }: Pick<Props, 'screen' | 'draftStatus' | 'onSave'>) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    // React가 렌더링한 고정 안내 문구를 유지한 채 실제 버튼으로 덮어 표시한다.
    // portal이 추가되어도 대상이 사라지지 않도록 data 속성으로 고정한다.
    const findSlot = () => {
      const root = document.querySelector('main.ax-entry-root');
      if (!root) return;
      const old = root.querySelector<HTMLElement>('[data-ax-draft-slot="true"]');
      if (old) { setSlot(old); return; }
      const candidates = root.querySelectorAll<HTMLElement>('span, div, p');
      const target = Array.from(candidates).find((node) =>
        node.children.length === 0 && node.textContent?.trim() === '변경 사항 저장됨'
      );
      if (target) {
        target.setAttribute('data-ax-draft-slot', 'true');
        setSlot(target);
      }
    };
    findSlot();
    const observer = new MutationObserver(findSlot);
    const root = document.querySelector('#root');
    if (root) observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [screen]);

  if (!slot) return null;
  const label = draftStatus === 'saving' ? '저장 중...' :
    draftStatus === 'saved' ? '✓ 변경 사항 저장됨' :
    draftStatus === 'error' ? '저장 실패 · 재시도' : '임시저장';
  return createPortal(
    <button type="button" className="ax-draft-save-button"
      title="현재 프로젝트를 MySQL에 임시저장합니다"
      disabled={draftStatus === 'saving'}
      onClick={(event) => { event.stopPropagation(); onSave(); }}>
      {label}
    </button>, slot,
  );
}

/**
 * Figma에서 디자인만 있는 버튼의 클릭을 공통 이벤트로 보완한다.
 * React의 이벤트 캡처 단계에서 처리하므로 기존 컴포넌트를 수정할 필요가 없다.
 */
export function handleAXPageClick(
  event: React.MouseEvent<HTMLElement>,
  { screen, onNavigate, onSetValue }: Pick<Props, 'screen' | 'onNavigate' | 'onSetValue'>,
): void {
  if (!(event.target instanceof Element)) return;
  const target = event.target;
  const linkOrButton = target.closest<HTMLElement>('a, button, [role="button"], [data-name="Radio Button"]');
  if (!linkOrButton) return;
  const text = (linkOrButton.textContent || '').trim();
  const name = linkOrButton.getAttribute('data-name') || '';

  let nextScreen: string | null = null;
  if (screen.startsWith('naming')) {
    if (name === '동작 / 후보 다시 비교') nextScreen = 'naming';
    else if (name === '동작 / 이 이름 확정 · 판매 계획') nextScreen = 'sns_channel';
    else if (name === 'Action / 다른 이름 3개 추천받기') nextScreen = 'naming_more';
    else if (name === 'Action / 직접 입력하기') nextScreen = 'naming_manual';
    else if (name === 'Action / 브랜드 방향 변경') nextScreen = 'brand';
  }
  if (nextScreen) {
    event.preventDefault();
    event.stopPropagation();
    onNavigate(nextScreen);
    return;
  }

  if (screen === 'sns_channel' || screen === 'sns_channel_variant') {
    const radio = target.closest<HTMLElement>('[data-name="Radio Button"]');
    const channelName = (radio || linkOrButton).getAttribute('data-name') || '';
    const channelText = (radio || linkOrButton).textContent || '';
    for (const channel of ['인스타그램', '유튜브', '네이버 블로그', '틱톡']) {
      if (channelName === `${channel} 선택` || (radio && channelText.includes(channel))) {
        event.preventDefault();
        event.stopPropagation();
        onSetValue('snsChannel', channel);
        return;
      }
    }
  }
}
