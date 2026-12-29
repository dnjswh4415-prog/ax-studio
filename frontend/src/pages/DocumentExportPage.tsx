import { ActionButton } from '../components/ActionButton';
import { DocumentWorkspace } from '../features/project-results/DocumentWorkspace';

export type DocumentExportPageState = 'document_export';

export default function DocumentExportPage() {
  return (
    <DocumentWorkspace screen="document_export">
      <main className="ax-document-tool" aria-labelledby="document-export-heading">
        <header className="ax-document-tool-header">
          <h1 id="document-export-heading" className="ax-headline-32">문서 내보내기 안내</h1>
          <p className="ax-document-example-note">판매 준비서 예시의 형식과 구성을 보여드려요. 이 화면에서는 PDF를 생성하거나 저장하지 않아요.</p>
        </header>
        <section className="ax-document-card" aria-labelledby="document-example-heading" data-name="내보내기 문서 설정">
          <h2 id="document-example-heading" className="ax-title-22">판매 준비서 예시</h2>
          <p className="ax-body-16">결온</p>
          <dl className="ax-document-fields">
            <div><dt>파일 형식</dt><dd>PDF (.pdf)</dd></div>
            <div><dt>용지 크기</dt><dd>A4</dd></div>
            <div><dt>문서 구성</dt><dd>상품 기획 · 브랜드 · 홍보 문구 · 판매 계획</dd></div>
          </dl>
          <div className="ax-document-toolbar" data-name="내보내기 작업">
            <ActionButton as="link" href="/document" className="ax-document-action"
              label="결과물 목록으로" interaction={{ type: 'navigate', screen: 'document' }} />
            <ActionButton as="link" href="/document_preview" className="ax-document-action ax-primary-work"
              label="판매 준비서 예시 보기" interaction={{ type: 'navigate', screen: 'document_preview' }} />
            <ActionButton as="link" href="/check" className="ax-document-action"
              label="공개 준비 점검" interaction={{ type: 'navigate', screen: 'check' }} />
          </div>
        </section>
        <aside className="ax-document-card ax-document-guidance" aria-labelledby="document-guidance-heading">
          <div>
            <h2 id="document-guidance-heading" className="ax-title-22">최종 문서를 공유하기 전 한 번 더 확인해요</h2>
            <p>미정인 문구와 숫자, 연락처·배송 조건을 확인하면 검토하기 편한 자료가 됩니다.</p>
          </div>
          <div>
            <h3 className="ax-label-13">이어서 할 수 있는 일</h3>
            <p>문서를 확인한 뒤 공개 준비 점검과 외부 판매 링크로 이어갑니다.</p>
          </div>
        </aside>
      </main>
    </DocumentWorkspace>
  );
}