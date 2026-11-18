import type { MouseEvent } from 'react';

export type DraftStatus = 'idle' | 'saving' | 'saved' | 'error';

type Props = {
  screen: string;
  onNavigate: (screen: string) => void;
  onSetValue: (key: string, value: string) => void;
};

/**
 * Figma에서 디자인만 있는 버튼의 클릭을 공통 이벤트로 보완한다.
 * React의 이벤트 캡처 단계에서 처리하므로 기존 컴포넌트를 수정할 필요가 없다.
 */
export function handleAXPageClick(
  event: MouseEvent<HTMLElement>,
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
