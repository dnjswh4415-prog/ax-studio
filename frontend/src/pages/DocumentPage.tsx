import { DocumentWorkspace } from '../features/project-results/DocumentWorkspace';
import ProjectResultsArchive from '../features/project-results/ProjectResultsArchive';

export type DocumentPageState = 'document';

export default function DocumentPage() {
  return <DocumentWorkspace screen="document"><ProjectResultsArchive /></DocumentWorkspace>;
}
