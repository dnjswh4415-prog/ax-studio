import { useEffect } from 'react';

/**
 * Figma에서 생성된 원본 Sidebar/AuthHeader를 대량 수정하지 않고,
 * 좌측 상단 AX Studio 로고만 홈 버튼으로 활성화합니다.
 */
export function AXLogoNavigation() {
  useEffect(() => {
    const selector = '[data-name="Sidebar"] > [data-name="Container"], [data-name="Global header"] > [data-name="B / AX mark"]';
    const enhance = () => {
      const items = Array.from(document.querySelectorAll<HTMLElement>(selector));
      document.querySelectorAll<HTMLElement>('[data-name="Global header"] > *').forEach((el) => {
        if (el.textContent?.trim() === 'AX Studio') items.push(el);
      });
      items.forEach((el) => {
        if (el.getAttribute('data-ax-logo-home') === 'true') return;
        el.setAttribute('data-ax-logo-home', 'true');
        el.setAttribute('role', 'link');
        el.setAttribute('tabindex', '0');
        el.setAttribute('title', 'AX Studio 홈으로 이동');
      });
    };
    const navigate = () => {
      const authenticated = !!sessionStorage.getItem('ax_access_token');
      const dest = authenticated ? '/home' : '/landing';
      if (window.location.pathname === dest) return;
      window.history.pushState({}, '', dest);
      window.dispatchEvent(new PopStateEvent('popstate'));
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('[data-ax-logo-home="true"]')) return;
      event.preventDefault();
      event.stopPropagation();
      navigate();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target;
      if (!(target instanceof Element) || !target.matches('[data-ax-logo-home="true"]')) return;
      event.preventDefault();
      event.stopPropagation();
      navigate();
    };
    enhance();
    const observer = new MutationObserver(enhance);
    const root = document.getElementById('root');
    if (root) observer.observe(root, { childList: true, subtree: true });
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      observer.disconnect();
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, []);
  return null;
}
