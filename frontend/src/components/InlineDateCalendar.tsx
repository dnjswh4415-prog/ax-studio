import { useEffect, useRef, useState } from 'react';
import './inline-date-calendar.css';
type Props = { value: string; onChange: (date: string) => void; id?: string };
const weekdays = ['일','월','화','수','목','금','토'];
const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parsedDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s);
  if (m) {
    const year = +m[1], month = +m[2]-1, day = +(m[3] ?? 1);
    const d = new Date(year, month, day);
    if (d.getFullYear()===year && d.getMonth()===month && d.getDate()===day) return d;
  }
  return new Date();
};
export function InlineDateCalendar({value,onChange,id='ax-start-date'}: Props) {
  const [open,setOpen]=useState(false);
  const [shown,setShown]=useState(()=>{const d=parsedDate(value);return new Date(d.getFullYear(),d.getMonth(),1)});
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const listener=(e:PointerEvent)=>{if(e.target instanceof Node && !root.current?.contains(e.target))setOpen(false)};
    document.addEventListener('pointerdown',listener);
    return ()=>document.removeEventListener('pointerdown',listener);
  },[open]);
  const first=new Date(shown.getFullYear(),shown.getMonth(),1).getDay();
  const count=new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
  const changeMonth=(delta:number)=>setShown(new Date(shown.getFullYear(),shown.getMonth()+delta,1));
  return <div className="ax-inline-date" ref={root}>
    <button id={id} type="button" className="ax-inline-date-trigger" aria-haspopup="dialog" aria-expanded={open}
      onClick={()=>{const d=parsedDate(value);setShown(new Date(d.getFullYear(),d.getMonth(),1));setOpen(o=>!o)}}>
      <span>{value || '연도, 월, 날짜 선택'}</span><span aria-hidden="true">▦</span>
    </button>
    {open && <div className="ax-inline-date-popover" role="dialog" aria-label="날짜 선택">
      <div className="ax-inline-date-month">
        <button type="button" aria-label="이전 달" onClick={()=>changeMonth(-1)}>‹</button>
        <strong>{shown.getFullYear()}년 {shown.getMonth()+1}월</strong>
        <button type="button" aria-label="다음 달" onClick={()=>changeMonth(1)}>›</button>
      </div>
      <div className="ax-inline-date-days">
        {weekdays.map(d=><span key={d}>{d}</span>)}
        {Array.from({length:first},(_,i)=><span key={`blank-${i}`}/>)}
        {Array.from({length:count},(_,i)=>{
          const d=new Date(shown.getFullYear(),shown.getMonth(),i+1),date=fmt(d);
          return <button type="button" key={date} className={date===value?'selected':''}
            aria-label={date} aria-pressed={date===value}
            onClick={()=>{onChange(date);setOpen(false)}}>{i+1}</button>;
        })}
      </div>
      <div className="ax-inline-date-footer">
        <button type="button" onClick={()=>{onChange('');setOpen(false)}}>선택 해제</button>
        <button type="button" onClick={()=>{onChange(fmt(new Date()));setOpen(false)}}>오늘 선택</button>
      </div>
    </div>}
  </div>;
}
