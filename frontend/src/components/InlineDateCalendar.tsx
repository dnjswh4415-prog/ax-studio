import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './inline-date-calendar.css';

type Props = { value: string; onChange: (date: string) => void; id?: string };
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const fmt = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

function parsedDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  if (m) {
    const year = Number(m[1]), month = Number(m[2]) - 1, day = Number(m[3] || '1');
    const d = new Date(year, month, day);
    if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) return d;
  }
  return new Date();
}

type Position = { left: number; top: number };

/**
 * 팝업은 document.body에 Portal로 띄웁니다.
 * 기존 Figma 배율(transform: scale)과 overflow: hidden에 잘리지 않습니다.
 */
export function InlineDateCalendar({ value, onChange, id = 'ax-start-date' }: Props) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(() => {
    const date = parsedDate(value);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [position, setPosition] = useState<Position>({ left: 0, top: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const reposition = () => {
      const anchor = trigger.current?.getBoundingClientRect();
      if (!anchor) return;
      const width = Math.min(244, Math.max(210, window.innerWidth - 16));
      const height = popup.current?.getBoundingClientRect().height || 298;
      const left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8));
      const above = anchor.bottom + height + 8 > window.innerHeight;
      const top = above
        ? Math.max(8, anchor.top - height - 6)
        : Math.max(8, Math.min(anchor.bottom + 6, window.innerHeight - height - 8));
      setPosition({ left, top });
    };
    reposition();
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, shown]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!trigger.current?.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const firstWeekday = new Date(shown.getFullYear(), shown.getMonth(), 1).getDay();
  const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  const changeMonth = (offset: number) =>
    setShown(new Date(shown.getFullYear(), shown.getMonth() + offset, 1));

  const calendar = open && createPortal(
    <div ref={popup} className="ax-inline-date-popover" role="dialog" aria-label="날짜 선택"
      style={{ position: 'fixed', top: position.top, left: position.left }}>
      <header className="ax-inline-date-month">
        <button type="button" aria-label="이전 달" onClick={() => changeMonth(-1)}>‹</button>
        <strong>{shown.getFullYear()}년 {shown.getMonth() + 1}월</strong>
        <button type="button" aria-label="다음 달" onClick={() => changeMonth(1)}>›</button>
      </header>
      <div className="ax-inline-date-days" aria-label="달력">
        {weekdays.map(day => <span key={day}>{day}</span>)}
        {Array.from({ length: firstWeekday }, (_, i) => <span key={'empty-' + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const day = new Date(shown.getFullYear(), shown.getMonth(), i + 1);
          const date = fmt(day);
          return (
            <button type="button" key={date} className={value === date ? 'selected' : ''}
              aria-label={date} aria-pressed={value === date}
              onClick={() => { onChange(date); setOpen(false); }}>{i + 1}</button>
          );
        })}
      </div>
      <footer className="ax-inline-date-footer">
        <button type="button" onClick={() => { onChange(''); setOpen(false); }}>선택 해제</button>
        <button type="button" onClick={() => { onChange(fmt(new Date())); setOpen(false); }}>오늘 선택</button>
      </footer>
    </div>,
    document.body,
  );

  return (
    <div className="ax-inline-date">
      <button ref={trigger} id={id} type="button" className="ax-inline-date-trigger"
        aria-haspopup="dialog" aria-expanded={open} onClick={() => {
          const date = parsedDate(value);
          setShown(new Date(date.getFullYear(), date.getMonth(), 1));
          setOpen(previous => !previous);
        }}>
        <span>{value || '연도, 월, 날짜 선택'}</span><span aria-hidden="true">▦</span>
      </button>
      {calendar}
    </div>
  );
}
