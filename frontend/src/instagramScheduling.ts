export function instagramKstParts(date:Date):{date:string;time:string}{
  const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(date).split(' ');
  return {date:parts[0],time:parts[1]};
}
export function instagramScheduleInstant(date:string,time:string):string{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))throw new Error('예약 날짜와 시간을 확인해 주세요.');
  const value=new Date(`${date}T${time}:00+09:00`);
  if(!Number.isFinite(value.getTime()))throw new Error('올바른 예약 시각을 선택해 주세요.');
  const roundtrip=instagramKstParts(value);
  if(roundtrip.date!==date||roundtrip.time!==time)throw new Error('올바른 예약 시각을 선택해 주세요.');
  return value.toISOString();
}
export function instagramQuickTime(kind:'tonight'|'tomorrow'|'weekend',now=new Date()):{date:string;time:string}{
  const day=new Date(instagramKstParts(now).date+'T00:00:00+09:00');
  if(kind==='tomorrow')day.setTime(day.getTime()+86400000);
  if(kind==='weekend'){const weekday=new Date(day.getTime()+9*3600000).getUTCDay();day.setTime(day.getTime()+((6-weekday+7)%7||7)*86400000);}
  return {date:instagramKstParts(day).date,time:kind==='tonight'?'19:00':kind==='tomorrow'?'09:00':'12:00'};
}
