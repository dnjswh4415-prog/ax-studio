import { useContext, useEffect, useRef, useState } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { InstagramConnection } from '../components/InstagramConnection';
import { activeProjectId } from '../workspaceApi';
import { loadBranding, type BrandingRecord } from '../brandingApi';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { getInstagramStatus, type InstagramStatus } from '../instagramApi';
import { buildInstagramCards, instagramFormats, instagramGoals, instagramViews, loadInstagramImages,
  saveInstagramImages, validateInstagramImage, readCards, renderInstagramCard, instagramZip,
  type InstagramView, type InstagramImage, type InstagramCard } from '../instagramStudio';
import instagramIcon from '../assets/73f5fc55-788d-447b-bb27-60a62f24d935.svg';
import '../instagram-studio.css';
import '../youtube-sns.css';

const labels: Record<InstagramView, string> = { connect:'계정 연결', format:'홍보 형식', content:'내용 입력', settings:'구성·분량', review:'결과 확인' };
const intro: Record<InstagramView, [string, string]> = {
  connect:['인스타그램 계정을 연결해 주세요', '연결하면 콘텐츠를 올릴 계정을 바로 확인할 수 있어요.'],
  format:['어떤 방식으로 이야기를 전할까요?', '방식에 따라 다음 화면에서 준비할 제목과 이미지가 달라져요.'],
  content:['카드에 들어갈 제목과 이미지를 넣어 볼까요?', '입력한 내용은 미리보기에 바로 반영돼요. 나중에 언제든 바꿀 수 있어요.'],
  settings:['장수와 메시지를 정해 볼까요?', '전하고 싶은 이야기의 깊이와 마지막 장에서 이끌 행동을 선택하세요.'],
  review:['이대로 내려받을까요?', '카드별 문구와 캡션을 확인하고, 이미지를 내려받아 Instagram에 직접 올려 주세요.'],
};
type Dialog = 'guide' | 'ai' | 'rebuild' | 'publish' | 'schedule' | 'tags' | 'collaborators' | 'downloaded' | null;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : '작업을 완료하지 못했습니다.';

export default function SnsInstagramPage() {
  const studio = useContext(StudioContext);
  const values = studio?.values ?? {};
  const project = activeProjectId();
  const view: InstagramView = instagramViews.includes(values.instagramView as InstagramView) ? values.instagramView as InstagramView : 'connect';
  const text = (key: string) => String(values[key] ?? '');
  const title = text('instagramTitle'), description = text('instagramDescription');
  const format = text('snsFormat'), count = Number(values.snsCount) || 5, goal = text('snsGoal');
  const cards = readCards(values.instagramCards);
  const color = /^#[0-9a-f]{6}$/i.test(text('instagramColor')) ? text('instagramColor') : '#f3e7df';
  const [images, setImages] = useState<InstagramImage[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [imagesReady, setImagesReady] = useState(false);
  const [branding, setBranding] = useState<BrandingRecord | null>(null);
  const [account, setAccount] = useState<InstagramStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [slide, setSlide] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [rendered, setRendered] = useState(0);
  const [schedule, setSchedule] = useState('');
  const [approval, setApproval] = useState(false);
  const [scope, setScope] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const replaceIndex = useRef<number | null>(null);
  const mounted = useRef(true);
  const locked = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const brand = branding?.brandName || text('brandName') || text('projectName');
  const connected = account?.accounts.filter(item => item.status === 'CONNECTED') || [];
  const selectedAccount = connected.find(item => String(item.id) === text('instagramAccountId')) || connected[0];
  const caption = text('instagramCaption');
  const activeCard = view === 'review' ? cards[Math.min(slide, cards.length - 1)] : undefined;
  const previewCount = view === 'review' ? cards.length || count : count;
  const currentImage = activeCard ? urls[activeCard.imageId] : images.length ? urls[images[Math.min(slide, images.length - 1)].id] : '';

  useEffect(() => {
    mounted.current = true;
    let alive = true;
    setImagesReady(false);
    try {
      const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
      if (!user?.id || !project) throw new Error('로그인 후 프로젝트를 선택해 주세요.');
      const namespace = `${user.id}:${project}`;
      setScope(namespace);
      void loadInstagramImages(namespace).then(list => { if (alive) setImages(list); })
        .catch(failure => { if (alive) setError(errorMessage(failure)); })
        .finally(() => { if (alive) setImagesReady(true); });
      void loadBranding(project).then(record => { if (alive) setBranding(record); })
        .catch(failure => { if (alive) setError(errorMessage(failure)); });
    } catch (failure) { setError(errorMessage(failure)); setImagesReady(true); }
    return () => { alive = false; mounted.current = false; };
  }, [project]);

  useEffect(() => {
    const next = Object.fromEntries(images.map(image => [image.id, URL.createObjectURL(image.blob)]));
    setUrls(next);
    return () => Object.values(next).forEach(url => URL.revokeObjectURL(url));
  }, [images]);

  useEffect(() => {
    if (!project) return;
    let alive = true;
    const refresh = () => void getInstagramStatus(project).then(status => { if (alive) setAccount(status); })
      .catch(failure => { if (alive && view !== 'connect') setError(errorMessage(failure)); });
    refresh(); window.addEventListener('focus', refresh);
    return () => { alive = false; window.removeEventListener('focus', refresh); };
  }, [project, view]);

  useEffect(() => { setSlide(0); }, [view, cards.length, count]);
  useEffect(() => {
    if (dialog && !dialogRef.current?.open) dialogRef.current?.showModal();
    else if (!dialog) dialogRef.current?.close();
  }, [dialog]);

  const set = (key: string, value: string | number | boolean) => studio?.setValue(key, value);
  const change = (key: string, value: string | number | boolean) => { set(key, value); setApproval(false); setNotice(''); };
  const persist = async (changes: Record<string, string | number | boolean> = {}) => {
    if (!project) throw new Error('프로젝트를 먼저 선택해 주세요.');
    await saveAxDraft('sns_instagram', projectValues({ ...values, ...changes, snsChannel:'인스타그램' }));
    if (mounted.current) Object.entries(changes).forEach(([key, value]) => set(key, value));
  };
  const task = async (work: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError(''); setNotice('');
    try { await work(); }
    catch (failure) { if (mounted.current) setError(errorMessage(failure)); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  };
  const go = (next: InstagramView) => void task(async () => {
    await persist({ instagramView:next });
    if (mounted.current) { setApproval(false); setDialog(null); }
  });
  const previous = () => {
    if (view === 'connect') studio?.navigate('sns_channel');
    else go(instagramViews[instagramViews.indexOf(view) - 1]);
  };
  const importBrand = () => void task(async () => {
    if (!project) return;
    const record = await loadBranding(project);
    if (!record?.brandName && !record?.slogan) throw new Error('저장된 브랜드명·슬로건이 없습니다. 브랜딩 단계에서 먼저 작성해 주세요.');
    if (!mounted.current) return;
    setBranding(record);
    change('instagramTitle', (record?.slogan || record?.brandName || '').slice(0, 30));
    change('instagramDescription', (record?.brandName || '').slice(0, 50));
    setNotice('저장된 브랜딩 정보를 불러왔습니다.');
  });
  const chooseImage = (index: number | null) => {
    replaceIndex.current = index;
    if (picker.current) { picker.current.multiple = index === null; picker.current.click(); }
  };
  const addImages = (files: File[]) => void task(async () => {
    if (!scope || !imagesReady) throw new Error('프로젝트 이미지 저장소를 확인해 주세요.');
    if (!files.length) return;
    const replacing = replaceIndex.current; replaceIndex.current = null;
    if (replacing === null && images.length + files.length > 7) throw new Error('이미지는 최대 7장까지 추가할 수 있습니다.');
    if (replacing !== null && files.length !== 1) throw new Error('교체할 이미지는 한 장만 선택해 주세요.');
    const added = await Promise.all(files.map(validateInstagramImage));
    const next = [...images];
    if (replacing !== null && next[replacing]) next[replacing] = { ...added[0], id:next[replacing].id };
    else next.push(...added);
    await saveInstagramImages(scope, next);
    if (mounted.current) { setImages(next); change('instagramImageCount',next.length); setNotice('이미지를 저장했습니다.'); }
  });
  const updateImages = (next: InstagramImage[]) => void task(async () => {
    await saveInstagramImages(scope, next);
    if (mounted.current) { setImages(next); change('instagramImageCount',next.length); setApproval(false); }
  });
  const moveImage = (from: number, to: number) => {
    if (from < 0 || to < 0 || from >= images.length || to >= images.length || from === to) return;
    const next = [...images]; next.splice(to, 0, next.splice(from, 1)[0]); updateImages(next);
  };
  const build = () => void task(async () => {
    if (!instagramFormats.includes(format as typeof instagramFormats[number])) throw new Error('홍보 형식을 먼저 선택해 주세요.');
    if (!instagramGoals.includes(goal as typeof instagramGoals[number])) throw new Error('마지막 장의 목표를 선택해 주세요.');
    if (!title.trim() || !images.length) throw new Error('제목과 이미지를 먼저 입력해 주세요.');
    const next = buildInstagramCards({ title, description, brand, format, goal, count, imageIds:images.map(image => image.id) });
    await persist({ instagramCards:JSON.stringify(next), instagramCaption:[title.trim(), description.trim()].filter(Boolean).join('\n\n'),
      instagramView:'review', instagramComposition:'manual', instagramSource:JSON.stringify([title,description,format,count,goal]) });
    if (mounted.current) setNotice('입력 내용으로 편집용 카드를 구성했습니다. 중간 카드의 본문을 채워 주세요.');
  });
  const editCard = (changes: Partial<InstagramCard>) => {
    if (!activeCard) return;
    change('instagramCards', JSON.stringify(cards.map(card => card.id === activeCard.id ? { ...card, ...changes } : card)));
  };
  const requestBuild = () => cards.length ? setDialog('rebuild') : build();
  const moveCard = (from: number, to: number) => {
    if (to < 0 || to >= cards.length) return;
    const next = [...cards]; next.splice(to, 0, next.splice(from, 1)[0]);
    change('instagramCards', JSON.stringify(next)); setSlide(to);
  };
  const copyCaption = () => void task(async () => {
    if (!caption.trim()) throw new Error('복사할 캡션을 먼저 입력해 주세요.');
    await navigator.clipboard.writeText(caption); setNotice('캡션을 복사했습니다.');
  });
  const exportCards = () => void task(async () => {
    if (!cards.length) throw new Error('카드를 먼저 구성해 주세요.');
    if (cards.some(card => !images.some(image => image.id === card.imageId))) throw new Error('카드의 이미지가 누락됐습니다. 이미지를 다시 선택해 주세요.');
    if (cards.some(card => !card.title.trim() || !card.body.trim())) throw new Error('모든 카드의 제목과 본문을 채워 주세요.');
    await persist(); setRendered(0);
    const files: { name: string; blob: Blob }[] = [];
    for (const [index, card] of cards.entries()) {
      if (!mounted.current) return;
      files.push({ name:`card-${String(index + 1).padStart(2, '0')}.png`, blob:await renderInstagramCard(card, images.find(image => image.id === card.imageId), brand, color) });
      if (mounted.current) setRendered(index + 1);
    }
    files.push({ name:'caption.txt', blob:new Blob([caption], { type:'text/plain;charset=utf-8' }) });
    const archive = await instagramZip(files);
    if (!mounted.current) return;
    const url = URL.createObjectURL(archive), anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'instagram-cards.zip'; document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000); setDialog('downloaded');
  });
  const stale = cards.length > 0 && text('instagramSource') !== JSON.stringify([title,description,format,count,goal]);
  const preview = <div className="ig-preview" aria-label="카드 미리보기">
    <div className="ig-preview-heading"><strong>구성 미리보기</strong><span>입력 내용 반영</span></div>
    <div className="ig-card-art" style={{ backgroundColor:color }}>
      <small>{brand || '브랜드명'}</small><strong>{activeCard ? activeCard.title || '카드 제목을 입력해 주세요' : title || '제목을 입력해 주세요'}</strong>
      {currentImage ? <img src={currentImage} alt="현재 카드 이미지" /> : <div className="ig-image-placeholder">이미지를 추가해 주세요</div>}
      <p>{activeCard ? activeCard.body || '카드 본문을 입력해 주세요' : description || '한 줄 설명을 입력해 주세요'}</p>
      <small>{Math.min(slide + 1, previewCount)} / {previewCount}</small>
    </div>
    <div className="ig-preview-navigation"><span>{Math.min(slide + 1, previewCount)} / {previewCount}장</span>
      <button type="button" aria-label="이전 카드" disabled={slide === 0} onClick={() => setSlide(slide - 1)}>‹</button>
      <button type="button" aria-label="다음 카드" disabled={slide >= previewCount - 1} onClick={() => setSlide(slide + 1)}>›</button></div>
  </div>;

  return <DesignNode className="ax-c617493620 ig-studio" data-name="5단계 · 홍보 및 SNS / Instagram">
    <DesignNode className="ax-6540ca6d95" data-name="Workspace">
      <DesignNode className="ax-ae02c86c7b" data-name="Main workspace"><DesignNode className="ax-b8d0d3aabf" data-name="Task content">
        <section className="ig-workspace" aria-label="Instagram 홍보 콘텐츠">
          <div className="ig-step-row"><ol aria-label="Instagram 작업 순서">{instagramViews.map((step,index) => <li key={step} className={index <= instagramViews.indexOf(view) ? 'is-active' : ''}><i /></li>)}</ol>
            <span>{labels[view]}</span><span className="ig-channel-badge"><img src={instagramIcon} alt="" /> 인스타그램{format && view !== 'connect' ? ` · ${format}` : ''}</span></div>
          <header className="ig-heading"><p>5단계 · 홍보 및 SNS</p><h1>{intro[view][0]}</h1><p>{intro[view][1]}</p></header>
          {error && <div className="ig-alert" role="alert">{error}<button type="button" aria-label="오류 닫기" onClick={() => setError('')}>×</button></div>}
          {notice && <p className="ig-notice" role="status">{notice}</p>}
          <fieldset className="ig-fields" disabled={busy}>
          {view === 'connect' && <>
            <InstagramConnection projectId={project} />
            <aside className="ig-tip"><strong>비즈니스 또는 크리에이터 계정이 필요해요</strong><p>개인 계정은 연결 없이 콘텐츠를 준비하고 내려받아 직접 게시할 수 있어요.</p>
              <button type="button" className="ig-text-button" onClick={() => setDialog('guide')}>계정 전환 방법 보기</button></aside>
          </>}
          {view === 'format' && <div className="ig-format-grid">{instagramFormats.map((item,index) => <button type="button" key={item} className={'ig-format-card' + (format === item ? ' selected' : '')}
            aria-pressed={format === item} onClick={() => change('snsFormat',item)}>
            <span className="ig-format-art">{index === 0 ? '01  02  03' : index === 1 ? 'OUR STORY' : 'HOW TO'}</span>
            <strong>{item}<span className="ig-radio" /></strong><p>{['브랜드와 제품을 차근차근 소개해요.','브랜드가 시작된 이유와 가치를 전해요.','사용 순서와 유용한 정보를 정리해요.'][index]}</p>
            <small>필요한 것</small><span className="ig-pill">사진</span><span className="ig-pill">{['브랜드 소개','브랜드 이야기','사용 정보'][index]}</span>
          </button>)}</div>}
          {view === 'content' && <div className="ig-two-columns"><section className="ig-panel">
            <div className="ig-label-row"><label htmlFor="ig-title">제목 <em>필수</em></label><button type="button" className="ig-small-button" onClick={importBrand}>✦ 브랜드 문구 불러오기</button></div>
            <input id="ig-title" maxLength={30} value={title} onChange={event => change('instagramTitle',event.target.value)} placeholder="첫 장에 들어갈 제목을 입력해 주세요" /><small className="ig-counter">{title.length} / 30</small>
            <label htmlFor="ig-description">한 줄 설명</label><input id="ig-description" maxLength={50} value={description} onChange={event => change('instagramDescription',event.target.value)} placeholder="전하고 싶은 내용을 한 줄로 적어 주세요" /><small className="ig-counter">{description.length} / 50</small>
            <div className="ig-label-row"><strong>이미지 <em>필수</em></strong><span>{images.length} / 7장</span></div>
            <div className="ig-drop-zone" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (event.dataTransfer.files.length && !locked.current) { replaceIndex.current = null; addImages(Array.from(event.dataTransfer.files)); } }}>
              <div className="ig-image-list">{images.map((image,index) => <div className="ig-image-item" key={image.id} draggable={!busy} onDragStart={() => setDragging(index)}
                onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); event.stopPropagation(); if (dragging !== null) moveImage(dragging,index); setDragging(null); }}>
                <img src={urls[image.id]} alt={image.name} /><span>{index === 0 ? '대표' : index + 1}</span>
                <button type="button" className="ig-remove-image" aria-label={`${index + 1}번 이미지 삭제`} onClick={() => updateImages(images.filter(item => item.id !== image.id))}>×</button>
                <div><button type="button" aria-label={`${index + 1}번 이미지 앞으로`} disabled={index === 0} onClick={() => moveImage(index,index - 1)}>‹</button><button type="button" onClick={() => chooseImage(index)}>교체</button><button type="button" aria-label={`${index + 1}번 이미지 뒤로`} disabled={index === images.length - 1} onClick={() => moveImage(index,index + 1)}>›</button></div>
              </div>)}<button type="button" className="ig-add-image" disabled={!imagesReady || images.length >= 7} onClick={() => chooseImage(null)} aria-label="이미지 추가">＋</button></div>
              <p>JPG · PNG, 장당 10MB 이하. 끌거나 화살표로 순서를 바꿀 수 있어요.</p></div>
            <p className="ig-muted">이미지는 현재 브라우저에 저장됩니다. 다른 기기에서는 다시 추가해 주세요.</p>
            <button type="button" className="ig-text-button" onClick={() => setDialog('ai')}>✦ AI 이미지 생성 기능 안내</button>
            <input ref={picker} type="file" accept="image/jpeg,image/png" multiple={replaceIndex.current === null} hidden onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; addImages(files); }} />
          </section>{preview}</div>}
          {view === 'settings' && <div className="ig-two-columns"><div className="ig-settings">
            <section><h2>카드 장수 <small>한 가지 선택</small></h2><p>이야기를 얼마나 자세히 전할까요?</p><div className="ig-options" role="radiogroup" aria-label="카드 장수">{[3,5,7].map((number,index) => <button type="button" key={number} role="radio" aria-checked={Number(values.snsCount) === number} className={Number(values.snsCount) === number ? 'selected' : ''} onClick={() => change('snsCount',number)}><strong>{number}장<span className="ig-radio" /></strong><small>{['핵심만 간결하게','이야기의 흐름을 담아','제품을 더 자세하게'][index]}</small></button>)}</div></section>
            <section><h2>마지막 장의 목표 <small>한 가지 선택</small></h2><p>게시물을 본 뒤 어떤 행동을 바라나요?</p><div className="ig-options" role="radiogroup" aria-label="홍보 목표">{instagramGoals.map((item,index) => <button type="button" key={item} role="radio" aria-checked={goal === item} className={goal === item ? 'selected' : ''} onClick={() => change('snsGoal',item)}><strong>{item}<span className="ig-radio" /></strong><small>{['다시 보고 싶은 정보로 기억에 남겨요.','질문으로 생각을 나눠요.','자세한 상품 정보를 확인해요.'][index]}</small></button>)}</div></section>
            <aside className="ig-tip">입력한 제목·설명·이미지로 편집용 구성을 만듭니다. 중간 카드의 문구는 직접 작성할 수 있어요.</aside>
            <button type="button" className="ig-text-button" onClick={() => setDialog('ai')}>✦ AI로 구성안 만들기</button>
          </div>{preview}</div>}
          {view === 'review' && <>
            {!cards.length ? <div className="ig-empty"><h2>아직 구성된 카드가 없습니다.</h2><button type="button" className="ig-primary" onClick={() => go('settings')}>구성·분량으로 돌아가기</button></div> : <>
              {stale && <aside className="ig-alert">제목·형식·구성 설정이 변경됐습니다. 기존 편집본은 유지됩니다.<button type="button" onClick={() => go('settings')}>구성 다시 만들기</button></aside>}
              <div className="ig-two-columns ig-review"><div className="ig-review-editor">
                <section className="ig-panel"><div className="ig-label-row"><strong>카드 게시물 · {cards.length}장</strong><small>선택해서 문구와 순서를 바꿀 수 있어요.</small></div>
                  <div className="ig-card-strip">{cards.map((card,index) => <button type="button" key={card.id} className={slide === index ? 'selected' : ''} aria-label={`${index + 1}번 카드 편집`} onClick={() => setSlide(index)}>{index + 1}</button>)}</div>
                  <div className="ig-label-row"><strong>{slide + 1}번 카드 · {activeCard?.role}</strong><div><button type="button" className="ig-small-button" disabled={slide === 0} onClick={() => moveCard(slide,slide - 1)}>앞으로</button><button type="button" className="ig-small-button" disabled={slide === cards.length - 1} onClick={() => moveCard(slide,slide + 1)}>뒤로</button></div></div>
                  <label htmlFor="ig-card-title">카드 제목</label><input id="ig-card-title" maxLength={60} value={activeCard?.title || ''} onChange={event => editCard({ title:event.target.value })} />
                  <label htmlFor="ig-card-body">카드 본문</label><textarea id="ig-card-body" rows={3} maxLength={160} value={activeCard?.body || ''} onChange={event => editCard({ body:event.target.value })} placeholder="확인된 상품 정보와 전달할 내용을 적어 주세요" />
                  <label htmlFor="ig-card-image">카드 이미지</label><select id="ig-card-image" value={activeCard?.imageId || ''} onChange={event => editCard({ imageId:event.target.value })}>
                    {!images.some(image => image.id === activeCard?.imageId) && <option value="">이미지를 다시 선택해 주세요</option>}{images.map((image,index) => <option key={image.id} value={image.id}>{index + 1}. {image.name}</option>)}</select>
                </section>
                <section className="ig-panel"><label htmlFor="ig-caption">캡션</label><textarea id="ig-caption" rows={5} maxLength={2200} value={caption} onChange={event => change('instagramCaption',event.target.value)} placeholder="게시물 설명과 해시태그를 입력해 주세요" />
                  <div className="ig-label-row"><button type="button" className="ig-text-button" onClick={() => setDialog('ai')}>✦ AI로 다시 쓰기</button><small>{caption.length} / 2200</small></div></section>
                <div className="ig-extra-actions"><button type="button" onClick={() => setDialog('tags')}>인물 태그 <span>›</span></button><button type="button" onClick={() => setDialog('collaborators')}>공동 작업자 초대 <span>›</span></button></div>
              </div><div><div className="ig-account-preview"><span>◎ {selectedAccount ? `@${selectedAccount.username}` : '연결하지 않은 계정'}</span><button type="button" className="ig-text-button" onClick={() => go('connect')}>계정 {selectedAccount ? '변경' : '연결'}</button></div>{preview}
                <p className="ig-post-icons" aria-hidden="true">♡　○　▷</p><p className="ig-caption-preview">{caption || '캡션을 입력해 주세요.'}</p>
                <label className="ig-color">배경 색상<input type="color" aria-label="카드 배경 색상" value={color} onChange={event => change('instagramColor',event.target.value)} /></label>
                {connected.length > 1 && <label>대상 계정<select value={selectedAccount?.id || ''} onChange={event => change('instagramAccountId',event.target.value)}>{connected.map(item => <option key={item.id} value={item.id}>@{item.username}</option>)}</select></label>}
              </div></div>
              <label className="ig-approval"><input type="checkbox" checked={approval} onChange={event => setApproval(event.target.checked)} /> 카드 문구·이미지·캡션을 확인했습니다.</label>
              <aside className="ig-tip">자동 게시·예약 API는 아직 연결되지 않았습니다. 현재는 PNG 카드와 캡션을 내려받아 직접 게시할 수 있습니다.</aside>
            </>}
          </>}
          </fieldset>
          <footer className="ig-footer"><button type="button" className="ig-secondary" disabled={busy} onClick={previous}>← 이전 단계</button><div>
            <button type="button" className="ig-text-button" disabled={busy} onClick={() => void task(async () => { await persist(); if (mounted.current) setNotice('프로젝트에 저장했습니다.'); })}>임시저장</button>
            {view === 'connect' && <><button type="button" className="ig-text-button" disabled={busy} onClick={() => go('format')}>연결 없이 직접 올릴게요</button><button type="button" className="ig-primary" disabled={busy} onClick={() => go('format')}>홍보 형식 정하기 →</button></>}
            {view === 'format' && <button type="button" className="ig-primary" disabled={!format || busy} onClick={() => go('content')}>{format || '형식 선택 후'}로 계속하기 →</button>}
            {view === 'content' && <button type="button" className="ig-primary" disabled={!title.trim() || !images.length || busy || !imagesReady} onClick={() => go('settings')}>구성·분량 정하기 →</button>}
            {view === 'settings' && <button type="button" className="ig-primary" disabled={![3,5,7].includes(Number(values.snsCount)) || !goal || busy} onClick={requestBuild}>입력 내용으로 구성하기 →</button>}
            {view === 'review' && cards.length > 0 && <><button type="button" className="ig-secondary" disabled={busy} onClick={copyCaption}>캡션 복사</button><button type="button" className="ig-secondary" disabled={busy} onClick={() => setDialog('schedule')}>예약하기</button><button type="button" className="ig-secondary" disabled={busy} onClick={() => setDialog('publish')}>게시 기능 확인</button><button type="button" className="ig-primary" disabled={busy || !approval || stale || !imagesReady} onClick={exportCards}>{busy ? `${rendered} / ${cards.length}장 처리 중…` : `카드 ${cards.length}장 내려받기`}</button></>}
          </div></footer>
        </section>
      </DesignNode></DesignNode>
      <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing"><AXCoachPanel variant="sns_channel" /></DesignNode>
    </DesignNode><WorkspaceSidebar /><ProjectHeader variant="sns_channel" />
    <dialog ref={dialogRef} className="ig-dialog" aria-labelledby="ig-dialog-title" onCancel={() => setDialog(null)} onClose={() => setDialog(null)}>
      <button type="button" className="ig-dialog-close" aria-label="안내 닫기" onClick={() => setDialog(null)}>×</button>
      <span className="ig-dialog-icon">{dialog === 'downloaded' ? '✓' : '◎'}</span>
      <h2 id="ig-dialog-title">{dialog === 'guide' ? '프로페셔널 계정 연결 안내' : dialog === 'ai' ? 'AI 콘텐츠 기능을 준비 중이에요' : dialog === 'rebuild' ? '카드 구성을 다시 만들까요?' : dialog === 'downloaded' ? '카드 파일을 준비했어요' : dialog === 'schedule' ? '게시할 날짜를 정해 볼까요?' : dialog === 'tags' ? '인물 태그' : dialog === 'collaborators' ? '공동 작업자 초대' : 'Instagram 게시 안내'}</h2>
      {error && <p role="alert">{error}</p>}
      {dialog === 'rebuild' && <><p>직접 편집한 카드 문구와 캡션이 새 구성으로 바뀝니다. 기존 편집본이 필요하면 먼저 내려받아 주세요.</p><button type="button" className="ig-primary" disabled={busy} onClick={() => { setDialog(null); build(); }}>새 구성으로 바꾸기</button></>}
      {dialog === 'guide' && <><p>Instagram 앱의 프로필 설정에서 프로페셔널 계정 전환 항목을 확인해 주세요. 메뉴 이름은 앱 버전에 따라 다를 수 있어요.</p><p>비즈니스 또는 크리에이터 계정으로 전환한 뒤 돌아와 Meta 통합 로그인에서 계정 접근 권한을 승인해 주세요.</p></>}
      {dialog === 'ai' && <><p>콘텐츠 생성·캡션 수정 API가 아직 연결되지 않았습니다. 자동 생성 결과로 표시하지 않습니다.</p><p>지금은 입력 내용으로 카드를 구성하고 직접 문구를 작성하거나, 오른쪽 AX 코치에게 문구를 상담할 수 있어요.</p></>}
      {dialog === 'schedule' && <><p>날짜를 프로젝트 메모로 저장할 수 있습니다. 자동 예약 게시가 접수되지는 않습니다.</p><label htmlFor="ig-schedule">게시 희망 시각</label><input id="ig-schedule" type="datetime-local" value={schedule || text('instagramPublishMemo')} onChange={event => setSchedule(event.target.value)} /><button type="button" className="ig-primary" onClick={() => void task(async () => {
        const date = schedule || text('instagramPublishMemo'); if (!date || !Number.isFinite(new Date(date).getTime()) || new Date(date).getTime() <= Date.now()) throw new Error('현재 이후의 게시 희망 시각을 선택해 주세요.');
        await persist({ instagramPublishMemo:date }); if (mounted.current) { setDialog(null); setNotice('게시 희망 시각을 메모로 저장했습니다. 자동 예약은 등록되지 않았습니다.'); }
      })}>희망 시각 메모 저장</button></>}
      {(dialog === 'tags' || dialog === 'collaborators') && <p>이 기능의 API 지원 여부가 아직 확인되지 않아 사용할 수 없습니다. 내려받은 콘텐츠를 Instagram에서 게시할 때 설정해 주세요.</p>}
      {dialog === 'publish' && <><p>Instagram 게시 API가 아직 연결되지 않았습니다. 실제 게시 요청은 전송하지 않았습니다.</p><p>카드와 캡션을 내려받아 직접 올리거나 계정 연결 상태를 확인해 주세요.</p><button type="button" className="ig-secondary" onClick={() => go('connect')}>계정 연결 상태 확인</button></>}
      {dialog === 'downloaded' && <><p>카드 {cards.length}장과 caption.txt가 담긴 ZIP 다운로드를 요청했습니다. 브라우저 다운로드 목록을 확인해 주세요.</p><p>Instagram에 직접 게시할 때 카드 순서와 캡션을 한 번 더 확인해 주세요.</p><button type="button" className="ig-secondary" onClick={copyCaption}>캡션 복사</button></>}
      <button type="button" className="ig-secondary" onClick={() => setDialog(null)}>확인했어요</button>
    </dialog>
  </DesignNode>;
}
