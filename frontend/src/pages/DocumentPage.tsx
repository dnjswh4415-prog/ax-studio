import { DesignNode } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { StageProgress } from '../components/StageProgress';
import ProjectResultsArchive from '../features/project-results/ProjectResultsArchive';

export type DocumentPageState = 'document';

export default function DocumentPage() {
  return (
    <DesignNode className="ax-c617493620" data-name="08-01 · document / 결과물 모음" data-node-id="2262:5959">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="document" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <ProjectResultsArchive />
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant="document" />
      <ProjectHeader variant="document" />
    </DesignNode>
  );
}
