import type { ReactNode } from 'react';
import { DesignNode } from '../../interaction';
import { ProjectHeader } from '../../components/ProjectHeader';
import { WorkspaceSidebar } from '../../components/WorkspaceSidebar';
import '../../ax-tokens.css';
import './document-tools.css';

const pages = {
  document: ['08-01 · document / 결과물 모음', '2262:5959'],
  document_preview: ['08-02 · document_preview / 판매 준비서 미리보기', '2262:6067'],
  document_export: ['08-03 · document_export / 문서 내보내기', '2262:6194'],
} as const;

/** Keep the shared coach, progress and navigation; the guide applies to the task body. */
export function DocumentWorkspace({ screen, children }: { screen: keyof typeof pages; children: ReactNode }) {
  const [name, nodeId] = pages[screen];
  const layout = screen === 'document' ? 'browsing' : 'decision';
  return (
    <DesignNode className="ax-c617493620" data-name={name} data-node-id={nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <DesignNode className="ax-b8d0d3aabf ax-document-workspace" data-name="Task content">
            <div className={`ax-document-frame ax-document-frame--${layout} ax-body-14`}>{children}</div>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant={screen} />
      <ProjectHeader variant="document" />
    </DesignNode>
  );
}
