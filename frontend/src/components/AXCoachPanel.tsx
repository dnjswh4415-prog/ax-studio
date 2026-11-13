import { useContext, useLayoutEffect, useRef } from 'react';
import { runInteraction } from '../actions';
import { StudioContext } from '../interaction';
import { workflowStepForScreen, workflowSteps, type WorkflowStep } from '../workflow';
import { workflowStatus } from '../workflowStatus';
import coachIcon from '../assets/29c3c2fe-c407-4fe8-9f55-daf8b3dbc6d3.svg';
import './ax-coach.css';

const recommendations: Record<string, string> = {
  goal: '온라인 판매',
  channel: '펀딩 판매',
  sns_channel: '인스타그램',
  sns_format: '카드뉴스',
  sns_settings: '5장 · 저장 유도',
};

const stageQuestions: Record<WorkflowStep, string> = {
  product: '상품 설명과 타깃 고객에서 보완할 점이 있나요?',
  brand: '브랜드 콘셉트와 이름이 잘 어울리나요?',
  sns_channel: '이 프로젝트에 맞는 홍보 채널과 콘텐츠 형식을 추천해 주세요.',
  pricing: '현재 판매 가격과 예상 판매 수량에서 확인할 점이 있나요?',
  shipping: '제작과 배송 계획에 빠진 부분이 있나요?',
  story: '소개 페이지에서 고객에게 더 명확히 전달할 부분이 있나요?',
  document: '문서를 내보내기 전에 무엇을 확인하면 좋을까요?',
};

export function AXCoachPanel({ variant = 'default' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const chat = studio?.chat;
  const scroll = useRef<HTMLDivElement>(null);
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
  const recommendation = recommendations[studio.screen];
  const progress = workflowStatus(studio.values);
  const stage = workflowStepForScreen(studio.screen) ?? (studio.screen === 'plan'
    ? (Object.keys(workflowSteps) as WorkflowStep[]).find((step) => progress[step] === 'pending')
    : undefined);
  const stageLabel = stage ? workflowSteps[stage].label.replace(/^\d+\. /, '') :
    studio.screen === 'setup' ? '준비 상태 확인' :
    /^(goal|brand_goal|channel|store_goal)/.test(studio.screen) ? '목표·판매 방식 설정' :
    studio.screen === 'plan' ? '전체 단계' : '운영·후속 작업';
  const stageStatus = stage && progress[stage] === 'done' ? '작성 완료' :
    stage && progress[stage] === 'skipped' ? '기존 브랜드 활용' :
    !stage && studio.screen === 'plan' ? '작성 완료' : '진행 중';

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
        <img src={coachIcon} alt="" />
        <h2>AX 코치</h2>
        <button type="button" aria-expanded={chat.open} onClick={() => chat.setOpen(!chat.open)}>
          {chat.open ? '닫기' : '열기'}
        </button>
      </header>
      {chat.open && (
        <>
          {chat.projectId && (
            <div className="ax-coach-project" aria-label="진행 중인 프로젝트">
              <span>진행 중인 프로젝트</span>
              <strong className="ax-coach-project-name" title={studio.coachProjectName}>
                {studio.coachProjectName || '이름 미정'}
              </strong>
              <strong className="ax-coach-stage">{stageLabel}</strong>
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
                <strong>{message.role === 'user' ? '나' : 'AX 코치'}</strong>
                <p>{message.content}</p>
                {message.role === 'assistant' && navigator.clipboard && (
                  <button type="button" onClick={() => {
                    void navigator.clipboard.writeText(message.content).then(
                      () => studio.notice('답변을 복사했어요.'),
                      () => studio.notice('브라우저에서 복사를 허용해주세요.'),
                    );
                  }}>복사</button>
                )}
              </article>
            ))}
            {chat.pending && (
              <>
                <article className="ax-coach-message ax-coach-user">
                  <strong>나</strong>
                  <p>{chat.pending.question}</p>
                </article>
                <article className="ax-coach-message ax-coach-assistant">
                  <strong>AX 코치</strong>
                  {chat.pending.answer && <p>{chat.pending.answer}</p>}
                  <span role="status">{chat.pending.answer ? '답변 작성 중…' : '답변을 준비하고 있어요…'}</span>
                </article>
              </>
            )}
            {chat.loading && <p role="status">대화를 불러오고 있어요…</p>}
            {!chat.projectId && <p>프로젝트를 선택하거나 목표를 저장하면 코치와 대화할 수 있어요.</p>}
            {chat.ready && !chat.history.messages.length && !chat.pending && (
              <div className="ax-coach-intro">
                <strong>{stageLabel} 작업을 함께 준비해요</strong>
                <p>작성한 내용의 문제점과 개선 방향을 물어보세요.</p>
              </div>
            )}
          </div>
          {chat.error && <p className="ax-coach-error" role="alert">{chat.error}</p>}
          {chat.projectId && !chat.ready && !chat.loading && (
            <button className="ax-coach-reload" type="button" onClick={() => void chat.load()}>대화 갱신</button>
          )}
          {recommendation && (
            <div className="ax-coach-recommendation">
              <span>추천 · {recommendation}</span>
              <button type="button" onClick={() => runInteraction({ type: 'applyRecommendation' }, studio)}>적용하기</button>
            </div>
          )}
          {chat.ready && stage && !chat.pending && (
            <details className="ax-coach-prompts" open>
              <summary>추천 질문</summary>
              <button type="button" onClick={() => studio.setValue('coachQuestion', stageQuestions[stage])}>
                {stageQuestions[stage]}
              </button>
            </details>
          )}
          <form className="ax-coach-form" onSubmit={(event) => {
            event.preventDefault();
            if (canSend) studio.action('askCoach');
          }}>
            <textarea
              aria-label="AX 코치에게 질문"
              placeholder="AX 코치에게 질문하기"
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
            <button type="submit" disabled={!canSend}>보내기</button>
          </form>
        </>
      )}
    </section>
  );
}
