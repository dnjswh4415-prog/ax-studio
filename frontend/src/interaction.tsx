import { createContext, useContext, type HTMLAttributes, type AnchorHTMLAttributes, type ReactNode, Children, isValidElement, cloneElement } from 'react';

export type EntryAction = 'login' | 'signup' | 'checkEmail' | 'resetPassword' | 'kakao' | 'naver' | 'complete' | 'askCoach';
export interface EntryValues { [field: string]: string | boolean }
export interface InteractionContextValue {
  values: EntryValues;
  setValue: (key: string, value: string | boolean) => void;
  navigate: (screen: string) => void;
  action: (action: EntryAction, extra?: string) => void;
  showPassword: boolean;
  togglePassword: () => void;
  screen: string;
  notice: (message: string) => void;
}
export const InteractionContext = createContext<InteractionContextValue | null>(null);
function textOf(node: ReactNode): string {
  return Children.toArray(node).map(n => typeof n === 'string' || typeof n === 'number' ? String(n) : isValidElement<{children?:ReactNode}>(n) ? textOf(n.props.children) : '').join('');
}
function useInteraction() { return useContext(InteractionContext); }
type Props = HTMLAttributes<HTMLDivElement> & { 'data-name'?: string; 'data-node-id'?: string };
function act(name: string, text: string, c: InteractionContextValue): (() => void) | undefined {
  if (name.startsWith('action|')) {
    const target = /'to':'([^']+)'/.exec(name)?.[1];
    if (target) return () => target === 'home' ? c.action('complete') : c.navigate(target);
  }
  if (name.includes('비밀번호 보기')) return c.togglePassword;
  if (name.includes('카카오') && !name.startsWith('소셜')) return () => c.action('kakao');
  if (name.includes('네이버')) return () => c.action('naver');
  if (name === 'B / 로그인') return () => c.action('login');
  if (name === 'B / 회원가입') return () => c.action('signup');
  if (name === 'B / 중복확인') return () => c.action('checkEmail');
  if (name === 'B / 비밀번호 재설정') return () => c.action('resetPassword');
  if (name.includes('로그인 화면으로 돌아가기')) return () => c.navigate('login');
  if (name.includes('이메일 다시 입력')) return () => c.navigate('forgot');
  if (text.trim() === '비밀번호를 잊으셨나요?') return () => c.navigate('forgot');
  if (text.trim() === '회원가입') return () => c.navigate('signup');
  if (text.trim() === '로그인' && name.includes('로그인 링크')) return () => c.navigate('login');
  if (name === 'Button - 코치 답변 복사') return () => {
    const answer = document.querySelector('.ax-entry-root [data-name="Heading 3"]')?.parentElement?.textContent || '';
    if (navigator.clipboard) void navigator.clipboard.writeText(answer).then(()=>c.notice('코치 답변을 복사했어요.'),()=>c.notice('브라우저에서 복사를 허용해주세요.'));
    else c.notice('이 브라우저에서는 복사 기능을 사용할 수 없어요.');
  };
  if (name === 'Button - 답변이 도움이 돼요') return () => { c.setValue('coachHelpful', !c.values.coachHelpful);c.notice('의견을 반영했어요.'); };
  if (name === 'Button - 질문 보내기') return () => c.action('askCoach');
  if (name === 'Button' && text.trim() === '적용하기') return () => c.navigate(['channel','channel_selected'].includes(c.screen) ? 'channel_selected' : c.screen === 'setup' ? 'setup' : 'goal_selected');
  if (name === 'Button' && ['추천 이유를 더 알고 싶어요','무엇을 준비하면 좋을까요?'].includes(text.trim())) return () => { c.setValue('coachQuestion',text.trim());c.action('askCoach',text.trim()); };
  if (name === 'Button' && text.includes('추천 질문')) return () => c.setValue('questionsCollapsed',!c.values.questionsCollapsed);
}
export function DesignNode(props: Props) {
  const c = useInteraction(); const name = props['data-name'] || '';
  let {children,...rest}=props;
  if (c && name.startsWith('Input / ')) {
    const field=name.slice(8);const password=field.includes('비밀번호');
    const placeholder=textOf(children).trim();
    const first=Children.toArray(children)[0];
    const className=isValidElement<{className?:string}>(first) ? first.props.className : '';
    const defaultValue = c.screen === 'setup' || (c.screen === 'login_visible' && password) ? placeholder : '';
    children=<><input className={`${className||''} ax-native-input`} aria-label={field} name={field}
      type={password ? c.showPassword ? 'text':'password' : field.includes('이메일') ? 'email' : field.includes('전화') ? 'tel':'text'}
      autoComplete={password ? field.includes('확인') || c.screen.startsWith('signup') ? 'new-password':'current-password' : field==='이메일'?'email':field==='이름'?'name':'off'}
      value={String(c.values[field] ?? defaultValue)} placeholder={defaultValue ? undefined:placeholder}
      onChange={e=>c.setValue(field,e.target.value)} />{Children.toArray(children).slice(1)}</>;
  }
  if(c && name === 'Text Area - AX 코치에게 질문') children=<textarea className="ax-native-textarea" aria-label="AX 코치에게 질문" placeholder="AX 코치에게 무엇이든 물어보세요" value={String(c.values.coachQuestion||'')} onChange={e=>c.setValue('coachQuestion',e.target.value)} />;
  const text=textOf(props.children);const handle=c ? act(name,text,c):undefined;
  if(c && name==='Container' && props.className && c.values.questionsCollapsed && Children.toArray(children).some(n=>isValidElement<{children?:ReactNode}>(n) && textOf(n.props.children).includes('추천 이유를'))) return null;
  return <div {...rest} role={handle?'button':rest.role} tabIndex={handle?0:rest.tabIndex} aria-pressed={name==='Button - 답변이 도움이 돼요'?Boolean(c?.values.coachHelpful):undefined}
    onClick={handle ? e=>{e.stopPropagation();handle();}:rest.onClick}
    onKeyDown={handle?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();handle();}}:rest.onKeyDown}>{children}</div>;
}
export function DesignLink(props: AnchorHTMLAttributes<HTMLAnchorElement> & {'data-name'?:string}) {
  const c=useInteraction();const handle=c ? act(props['data-name']||'',textOf(props.children),c):undefined;
  return <a {...props} href={props.href||'#'} onClick={e=>{if(handle){e.preventDefault();e.stopPropagation();handle();}else if(!props.href)e.preventDefault();}} />;
}
export function DesignText(props: HTMLAttributes<HTMLParagraphElement> & {'data-name'?:string}) {
  const c=useInteraction();const text=textOf(props.children).trim();
  const handle=c ? act(props['data-name']||'',text,c):undefined;
  if(c && (text.startsWith('☐')||text.startsWith('☑'))){
    const key=text.includes('로그인')?'rememberMe':'termsAgreed';
    const checked=Boolean(c.values[key] ?? (c.screen==='signup_agreed'));
    return <p {...props}><label className="ax-check-label"><input className="ax-checkbox" type="checkbox" aria-label={key==='rememberMe'?'로그인 상태 유지':'개인정보 처리방침 동의'} checked={checked} onChange={e=>c.setValue(key,e.target.checked)} />{text.slice(1).trim()}</label></p>;
  }
  return <p {...props} role={handle?'button':props.role} tabIndex={handle?0:props.tabIndex} onClick={handle?e=>{e.stopPropagation();handle();}:props.onClick} onKeyDown={handle?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handle();}}:props.onKeyDown} />;
}
