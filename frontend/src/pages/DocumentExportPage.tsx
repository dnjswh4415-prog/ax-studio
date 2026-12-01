import { DesignNode, DesignText } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { TaskGuidance } from '../components/TaskGuidance';
import { DocumentWorkspace } from '../features/project-results/DocumentWorkspace';

export type DocumentExportPageState = 'document_export';

export default function DocumentExportPage() {
  return (
    <DocumentWorkspace screen="document_export">
      <h1 className="ax-71a4d78f50 ax-document-tool-title">문서 내보내기 안내</h1>
      <p className="ax-document-example-note">판매 준비서 예시의 형식과 구성을 보여드려요. 이 화면에서는 PDF를 생성하거나 저장하지 않아요.</p>
      <DesignNode className="ax-9762ecf680" data-name="내보내기 문서 설정">
        <DesignText className="ax-cedc871c1d">판매 준비서 예시</DesignText>
        <DesignText className="ax-3f5abd3b01">결온</DesignText>
        <DesignNode className="ax-8477c07bf8">
          <DesignText className="ax-2a8bd1889a">파일 형식   PDF (.pdf)</DesignText>
          <DesignText className="ax-2a8bd1889a">용지 크기   A4</DesignText>
          <DesignText className="ax-2158fa6ddb">문서 구성   상품 기획 · 브랜드 · 홍보 문구 · 판매 계획</DesignText>
        </DesignNode>
      </DesignNode>
      <DesignNode className="ax-b56901550e ax-document-toolbar" data-name="내보내기 작업">
        <ActionButton
          as="link" href="/document" className="ax-63e15e038a" data-name="AX/Secondary"
          labelClassName="ax-6239bf3b4c" label="결과물 목록으로" interaction={{ type: 'navigate', screen: 'document' }}
        />
        <ActionButton
          as="link" href="/document_preview" className="ax-46db9e1c2a" data-name="AX/Primary"
          labelClassName="ax-43043753ae" label="판매 준비서 예시 보기" interaction={{ type: 'navigate', screen: 'document_preview' }}
        />
        <ActionButton
          as="link" href="/check" className="ax-63e15e038a" data-name="AX/Secondary"
          labelClassName="ax-6239bf3b4c" label="공개 준비 점검" interaction={{ type: 'navigate', screen: 'check' }}
        />
      </DesignNode>
      <TaskGuidance variant="document" />
    </DocumentWorkspace>
  );
}
