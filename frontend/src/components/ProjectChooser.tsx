import { useEffect, useState } from 'react';
import { listAxProjects, type AxProjectSummary } from '../workspaceApi';

interface Props {
  onContinue: (project: AxProjectSummary) => void;
  onNew: () => void;
  onClose?: () => void;
}

export function ProjectChooser({ onContinue, onNew, onClose }: Props) {
  const [projects, setProjects] = useState<AxProjectSummary[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const reload = () => {
    setBusy(true);
    setError('');
    void listAxProjects().then(setProjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : '프로젝트를 불러오지 못했습니다.'))
      .finally(() => setBusy(false));
  };
  useEffect(() => { reload(); }, []);
  const btn = { border: '1px solid #e5dfd8', borderRadius: 10, padding: '10px 14px', cursor: 'pointer', background: '#fff', color: '#302d2a', fontWeight: 600 } as const;
  return (
    <div role="dialog" aria-modal="true" aria-label="AX 프로젝트 선택" style={{ position: 'fixed', zIndex: 1200, inset: 0, background: 'rgba(38,32,27,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'Noto Sans KR, sans-serif' }}>
      <section style={{ width: 'min(650px, 100%)', maxHeight: '85vh', overflowY: 'auto', background: '#fdfcfb', padding: 28, borderRadius: 18, boxShadow: '0 20px 70px #0002' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 24, color: '#302d2a' }}>AX Studio 프로젝트</h2>
          {onClose && <button style={btn} onClick={onClose}>닫기</button>}
        </div>
        <p style={{ color: '#756e68', fontSize: 14 }}>이전 작업을 이어서 작성하거나 새 프로젝트를 시작하세요.</p>
        <button onClick={onNew} style={{ ...btn, background: '#a6533b', color: 'white', borderColor: '#a6533b', width: '100%', textAlign: 'center', marginBottom: 14 }}>+ 새 프로젝트 만들기</button>
        {busy && <p>프로젝트 목록을 조회하는 중...</p>}
        {error && <div role="alert" style={{ color: '#a6533b' }}>{error}<button onClick={reload} style={{ ...btn, marginLeft: 12 }}>재시도</button></div>}
        {!busy && !error && projects.length === 0 && <p style={{ color: '#756e68' }}>아직 생성한 프로젝트가 없습니다.</p>}
        {!busy && projects.map(project => (
          <div key={project.id} style={{ border: '1px solid #e5dfd8', borderRadius: 12, padding: 16, marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <strong style={{ color: '#302d2a' }}>{project.title || '새 AX Studio 프로젝트'}</strong>
              <div style={{ color: '#756e68', fontSize: 12, marginTop: 6 }}>프로젝트 #{project.id} · {project.status} · 마지막 화면: {project.lastScreen || '목표 선택'}</div>
            </div>
            <button style={{ ...btn, flexShrink: 0 }} onClick={() => onContinue(project)}>이어하기</button>
          </div>
        ))}
      </section>
    </div>
  );
}
