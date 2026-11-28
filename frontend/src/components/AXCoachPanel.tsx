import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { allowedCoachFields } from '../coachApply';
import { suggestCoachChanges } from '../coachApi';
import { currentCoachWriting } from '../coachWriting';
import { StudioContext } from '../interaction';
import { workflowStepForScreen, workflowSteps, type WorkflowStep } from '../workflow';
import { workflowStatus } from '../workflowStatus';
import { stageMicroProgress } from '../stageMicroProgress';
import { listAxProjects, type AxProjectSummary } from '../workspaceApi';
import coachIcon from '../assets/29c3c2fe-c407-4fe8-9f55-daf8b3dbc6d3.svg';
// Reuse the toolbar's coach mark and the original Figma action icons.
import copyIcon from '../assets/a0913043-c866-4af7-8087-b6b4131e5b0e.svg';
import helpfulIcon from '../assets/3518edbe-4f23-4571-9179-370c31e33729.svg';
import sendIcon from '../assets/2743a5c1-c407-4b76-8ca5-119d688acdd8.svg';
import './ax-coach.css';
import './coach-mark-icon.css';

const recommendedWork: Record<WorkflowStep, { title: string; question: string }> = {
  product: { title:'상품 소개 다듬기', question:'내가 입력한 상품 설명을 더 명확하게 개선해 주세요.' },
  brand: { title:'브랜드 메시지 검토', question:'브랜드 콘셉트와 슬로건을 개선해 주세요.' },
  pricing: { title:'판매 가격 검토', question:'현재 판매 가격과 예상 수량의 개선점을 알려주세요.' },
  shipping: { title:'제작·배송 일정 검토', question:'제작 일정과 배송 계획에서 보완할 내용을 알려주세요.' },
  sns_channel: { title:'유튜브 홍보 준비', question:'이 상품에 맞는 유튜브 영상 주제와 제목을 추천해 주세요.' },
};

const stageQuestions: Record<WorkflowStep, string> = {
  product: '상품 설명과 타깃 고객에서 보완할 점이 있나요?',
  brand: '브랜드 콘셉트와 이름이 잘 어울리나요?',
  sns_channel: '유튜브에서 이 상품을 소개할 영상 주제와 구성을 추천해 주세요.',
  pricing: '현재 판매 가격과 예상 판매 수량에서 확인할 점이 있나요?',
  shipping: '제작과 배송 계획에 빠진 부분이 있나요?',
};

export function AXCoachPanel({ variant = 'default' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const chat = studio?.chat;
  const scroll = useRef<HTMLDivElement>(null);
  const [helpful,setHelpful] = useState<Record<number,boolean>>({});
  const [promptsOpen,setPromptsOpen] = useState(true);
  const [projects,setProjects] = useState<AxProjectSummary[]>([]);
  const [projectListStatus,setProjectListStatus] = useState<'loading'|'ready'|'error'>('loading');
  const [listRetry,setListRetry] = useState(0);
  const needsProject = Boolean(chat?.open && !chat.projectId);
  const token = sessionStorage.getItem('ax_access_token');
  useEffect(()=>{
    if(!needsProject||!token)return;
    let active=true;
    setProjects([]);
    setProjectListStatus('loading');
    void listAxProjects().then(items=>{
      if(active){setProjects([...items].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')));setProjectListStatus('ready');}
    }).catch(()=>{if(active)setProjectListStatus('error');});
    return()=>{active=false;};
  },[needsProject,token,listRetry]);
  const [applyingMessage, setApplyingMessage] = useState<number | null>(null);
  const [applyError, setApplyError] = useState('');
  const [lastApplied, setLastApplied] = useState<number | null>(null);
  const lastMessageId = chat?.history.messages.at(-1)?.id;

  useLayoutEffect(() => {
    const list = scroll.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat?.open, lastMessageId, chat?.pending]);

  if (!studio || !chat) return null;
  const style = ['sns_channel', 'sns_format', 'sns_settings'].includes(variant)
    ? 'ax-d019d9998a'
    : ['sns_format_variant_a', 'sns_channel_variant'].includes(variant)
      ? 'ax-ec20f70527'
      : 'ax-9db9e0cc7c';
  const question = String(studio.values.coachQuestion ?? '');
  const canSend = Boolean(chat.projectId && chat.ready && !chat.loading && !chat.pending && question.trim());
  const progress = workflowStatus(studio.values);
  const stage = workflowStepForScreen(studio.screen) ?? (studio.screen === 'plan'
    ? (Object.keys(workflowSteps) as WorkflowStep[]).find((step) => progress[step] === 'pending')
    : undefined);
  const instagram = studio.screen === 'sns_instagram' ||
    (studio.screen.startsWith('sns_') && studio.values.snsChannel === '인스타그램');
  const detail=studio.screen==='detail_page';
  const results=studio.screen.startsWith('document');
  const home=studio.screen==='home';
  const canApply=allowedCoachFields(studio.screen).length>0;
  const recommendation = detail ? {title:'상세페이지 구성 검토',question:'현재 상품 정보와 상세페이지 문구를 바탕으로 중복 설명을 줄이고 구매 설득력과 이미지 구성을 개선할 방법을 알려주세요.'} : results ? {title:'결과물 점검',question:'현재 프로젝트의 저장된 결과물 목록과 상품 정보를 참고해 추가로 준비할 자료를 알려주세요.'} : home ? {title:'다음 작업 추천',question:'현재 연결된 프로젝트에서 먼저 진행할 작업을 알려주세요.'} : stage === 'sns_channel' && instagram
    ? { title:'Instagram 콘텐츠 검토', question:'현재 프로젝트의 브랜딩과 입력한 카드 문구·캡션을 참고해 Instagram 홍보 콘텐츠를 개선해 주세요.' }
    : stage ? recommendedWork[stage] : undefined;
  const suggestedQuestion = detail ? '상세페이지 카피가 너무 길거나 반복되는 부분이 있나요?' : results ? '판매를 시작하기 전에 확인해야 할 결과물이나 누락된 정보가 있나요?' : home ? '이 프로젝트의 다음 작업은 무엇인가요?' : stage === 'sns_channel' && instagram
    ? '지금 작성한 Instagram 카드 문구와 캡션에서 보완할 점이 있나요?'
    : stage ? stageQuestions[stage] : '';
  const stageLabel = stage ? workflowSteps[stage].label.replace(/^\d+\. /, '') :
    detail ? '상세페이지 제작' : results ? '결과물 모음' : home ? '홈 · 작업 안내' :
    studio.screen === 'setup' ? '준비 상태 확인' :
    /^(goal|brand_goal|channel|store_goal)/.test(studio.screen) ? '목표·판매 방식 설정' :
    studio.screen === 'plan' ? '전체 단계' : '운영·후속 작업';
  const micro=stageMicroProgress(studio.screen,studio.values);
  const contextLabel=micro&&micro.current!==stageLabel ? stageLabel+' · '+micro.current : stageLabel;
  const stageStatus = stage && progress[stage] === 'done' ? '작성 완료' :
    stage && progress[stage] === 'skipped' ? '기존 브랜드 활용' :
    !stage && studio.screen === 'plan' ? '작성 완료' : '진행 중';

  const applyMessage = async (messageId: number) => {
    if (!chat.projectId || !studio.applyCoachChanges || applyingMessage !== null) return;
    const token = sessionStorage.getItem('ax_access_token');
    if (!token) { studio.notice('로그인이 만료됐습니다. 다시 로그인해주세요.'); return; }
    setApplyingMessage(messageId);
    setApplyError('');
    setLastApplied(null);
    try {
      const proposals = await suggestCoachChanges(chat.projectId, token, studio.screen,
        messageId, currentCoachWriting(studio.screen, studio.values, {}));
      if (await studio.applyCoachChanges(proposals)) setLastApplied(messageId);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : '추천안을 적용하지 못했습니다.');
    } finally { setApplyingMessage(null); }
  };

  return (
    <section
      className={`${style} ax-coach-chat`}
      data-name="Sidebar - AX 코치 대화창"
      data-open={chat.open}
      aria-label="AX 코치 대화창"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && chat.open) chat.setOpen(false);
      }}
    >
      <header className="ax-coach-header">
        <span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt="" />{chat.projectId&&<i className="ax-coach-online-dot"/>}</span>
        <div className="ax-coach-header-info"><h2>AX 코치</h2>
          <small>{chat.projectId&&<i aria-hidden="true"/>}{chat.projectId?(chat.loading?'대화 연결 중…':chat.ready?'프로젝트 정보 반영 중':'대화 연결 확인 필요'):'프로젝트 선택 후 대화 가능'}</small></div>
        <button type="button" aria-expanded={chat.open} onClick={() => chat.setOpen(!chat.open)}>
          {chat.open ? '닫기' : '열기'}
        </button>
      </header>
      {chat.open && (
        <>
          {detail&&<p className="ax-coach-scope-note">선택을 확정한 프로젝트의 문구와 구성 정보를 참고해요. 사진과 PNG 자체는 품질 검수 기능에서 확인할 수 있어요.</p>}
          {results&&<p className="ax-coach-scope-note">현재 연결된 프로젝트의 결과물 제목과 저장 정보에 대해 질문할 수 있어요.</p>}
          {chat.projectId && (
            <div className="ax-coach-project" aria-label="진행 중인 프로젝트">
              <span>진행 중인 프로젝트</span>
              <strong className="ax-coach-project-name" title={studio.coachProjectName}>
                {studio.coachProjectName || '이름 미정'}
              </strong>
              <strong className="ax-coach-stage">{contextLabel}</strong>
              <span className="ax-coach-stage-status">{stageStatus}</span>
            </div>
          )}
          <div className="ax-coach-history" aria-label="대화 내역" ref={scroll} tabIndex={0}>
            {chat.history.before !== null && (
              <button type="button" disabled={chat.loading || Boolean(chat.pending)} onClick={() => void chat.load(chat.history.before!)}>
                이전 대화 불러오기
              </button>
            )}
            {chat.history.messages.map((message) => (
              <article key={message.id} className={`ax-coach-message ax-coach-${message.role}`}>
                {message.role === 'assistant' ? <div className="ax-coach-answer-heading"><span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt=""/></span><strong>AX 코치</strong></div> : <strong className="ax-coach-sr-only">나</strong>}
                <p>{message.content}</p>
                {message.role === 'assistant' && (
                  <div className="ax-coach-message-actions">
                    {canApply&&<button type="button" className="ax-coach-apply"
                      disabled={applyingMessage !== null || !chat.ready || !studio.applyCoachChanges}
                      onClick={() => void applyMessage(message.id)}>
                      {applyingMessage === message.id ? '적용할 내용 분석 중...' :
                        lastApplied === message.id ? '✓ 반영됨' : '바로 적용하기'}
                    </button>}
                    {navigator.clipboard && <button type="button" className="ax-coach-icon-action" aria-label="코치 답변 복사" title="코치 답변 복사" onClick={() => {
                      void navigator.clipboard.writeText(message.content).then(
                        () => studio.notice('답변을 복사했어요.'),
                        () => studio.notice('브라우저에서 복사를 허용해주세요.'),
                      );
                    }}><img src={copyIcon} alt=""/></button>}
                    <button type="button" className="ax-coach-icon-action" title="답변이 도움이 돼요 (현재 화면)" aria-label="답변이 도움이 돼요" aria-pressed={Boolean(helpful[message.id])} onClick={()=>setHelpful(old=>({...old,[message.id]:!old[message.id]}))}><img src={helpfulIcon} alt=""/></button>
                  </div>
                )}
              </article>
            ))}
            {chat.pending && (
              <>
                <article className="ax-coach-message ax-coach-user">
                  <strong className="ax-coach-sr-only">나</strong>
                  <p>{chat.pending.question}</p>
                </article>
                <article className="ax-coach-message ax-coach-assistant">
                  <div className="ax-coach-answer-heading"><span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt=""/></span><strong>AX 코치</strong></div>
                  {chat.pending.answer && <p>{chat.pending.answer}</p>}
                  <span role="status">{chat.pending.answer ? '답변 작성 중…' : '답변을 준비하고 있어요…'}</span>
                </article>
              </>
            )}
            {chat.loading && <p role="status">대화를 불러오고 있어요…</p>}
            {!chat.projectId && <section className="ax-coach-project-picker" aria-label="AX 코치 프로젝트 선택">
              <strong>어떤 프로젝트를 도와드릴까요?</strong>
              <p>AX 코치는 선택한 프로젝트의 정보를 바탕으로 답변해요. 프로젝트를 선택하거나 새로 만들면 바로 질문할 수 있어요.</p>
              {projectListStatus==='loading' && <p role="status">프로젝트를 불러오는 중이에요…</p>}
              {projectListStatus==='error' && <div role="alert">프로젝트 목록을 불러오지 못했어요. <button type="button" onClick={()=>setListRetry(old=>old+1)}>다시 불러오기</button></div>}
              {projectListStatus==='ready' && projects.map(project=><button key={project.id} type="button" className="ax-coach-project-choice" onClick={()=>studio.openProject?.(project)}>{project.title||'새 프로젝트'}<span aria-hidden="true">→</span></button>)}
              {projectListStatus==='ready' && <button type="button" className="ax-coach-create-project" onClick={()=>studio.newProject?.()}>＋ 새 프로젝트 만들기</button>}
            </section>}
            {chat.ready && !chat.history.messages.length && !chat.pending && (
              <div className="ax-coach-intro">
                <div className="ax-coach-answer-heading"><span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt=""/></span><strong>AX 코치</strong></div>
                <strong>{stageLabel} 작업을 함께 준비해요</strong>
                <p>작성한 내용의 문제점과 개선 방향을 물어보세요.</p>
              </div>
            )}
            {recommendation && chat.projectId && !chat.pending && (
              <div className="ax-coach-recommendation">
                <div className="ax-coach-recommendation-copy">
                  <span>추천 작업</span>
                  <strong>{recommendation.title}</strong>
                  <small>질문을 보내면 단계에 맞는 제안을 받을 수 있어요.</small>
                </div>
                <button type="button" onClick={() => studio.setValue('coachQuestion', recommendation.question)}>질문 넣기</button>
              </div>
            )}
          </div>
          {chat.error && <p className="ax-coach-error" role="alert">{chat.error}</p>}
          {applyError && <p className="ax-coach-error" role="alert">{applyError}</p>}
          {chat.projectId && !chat.ready && !chat.loading && (
            <button className="ax-coach-reload" type="button" onClick={() => void chat.load()}>대화 다시 연결하기</button>
          )}
          {chat.projectId && <div className="ax-coach-composer">
          {chat.ready && suggestedQuestion && !chat.pending && (
            <details className="ax-coach-prompts" open={promptsOpen} onToggle={event=>setPromptsOpen(event.currentTarget.open)}>
              <summary>{promptsOpen?'추천 질문 접기':'추천 질문 펼치기'} <span aria-hidden="true">{promptsOpen?'⌃':'⌄'}</span></summary>
              <div className="ax-coach-prompt-chips">
                <button type="button" onClick={() => studio.setValue('coachQuestion', suggestedQuestion)}>무엇을 준비하면 좋을까요?</button>
                <button type="button" onClick={() => studio.setValue('coachQuestion', chat.history.messages.length?'추천 이유를 더 자세히 알려주세요.':(recommendation?.question||suggestedQuestion))}>추천 이유를 더 알고 싶어요</button>
              </div>
            </details>
          )}
          <form className="ax-coach-form" onSubmit={(event) => {
            event.preventDefault();
            if (canSend) studio.action('askCoach');
          }}>
            <textarea
              aria-label="AX 코치에게 질문"
              placeholder="AX 코치에게 무엇이든 물어보세요"
              maxLength={4000}
              value={question}
              disabled={!chat.projectId || Boolean(chat.pending)}
              onChange={(event) => studio.setValue('coachQuestion', event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  if (canSend) studio.action('askCoach');
                }
              }}
            />
            <div className="ax-coach-form-footer">
              <span className="ax-coach-stage-pill">{stageLabel}</span>
              <button type="submit" disabled={!canSend} aria-label="질문 보내기" title="질문 보내기"><img src={sendIcon} alt=""/></button>
            </div>
          </form>
          </div>}
        </>
      )}
    </section>
  );
}
