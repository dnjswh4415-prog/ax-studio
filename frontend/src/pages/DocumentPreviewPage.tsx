import { ActionButton } from '../components/ActionButton';
import { DocumentWorkspace } from '../features/project-results/DocumentWorkspace';

export type DocumentPreviewPageState = 'document_preview';

const productFields = [
  ['상품', '향수 50mL · 1병'],
  ['지향점', '일상의 작은 쉼'],
  ['소개', '잔잔하게 머무는 향으로 일상에 나만의 분위기를 더하는 향수'],
  ['고객', '나만의 향과 분위기를 찾는 사람'],
];
const sampleNumbers = [
  ['판매 가격', '24,000원'],
  ['제작 수량', '100개'],
  ['예상 판매 수량', '80개'],
  ['예상 손익', '424,000원'],
  ['손익분기 판매량', '62개'],
];

export default function DocumentPreviewPage() {
  return (
    <DocumentWorkspace screen="document_preview">
      <main className="ax-document-tool" aria-labelledby="document-preview-heading">
        <header className="ax-document-tool-header">
          <h1 id="document-preview-heading" className="ax-headline-32">판매 준비서 미리보기</h1>
          <p className="ax-document-example-note">시연용 예시 · 현재 프로젝트의 저장 문서가 아니에요</p>
          <div className="ax-document-toolbar" data-name="문서 도구">
            <ActionButton as="link" href="/document" className="ax-document-action"
              label="결과물 목록으로" interaction={{ type: 'navigate', screen: 'document' }} />
            <ActionButton as="link" href="/document_export" className="ax-document-action ax-primary-work"
              label="내보내기 안내" interaction={{ type: 'navigate', screen: 'document_export' }} />
          </div>
        </header>
        <article className="ax-document-card ax-document-paper" aria-label="A4 판매 준비서 예시" data-name="A4 판매 준비서">
          <header>
            <p className="ax-label-13 ax-document-kicker">AX STUDIO / 판매 준비서</p>
            <h2 className="ax-display-44">결온</h2>
            <p className="ax-body-16 ax-document-meta">시그니처 향수 50mL · 나의 공간에 머무는 작은 쉼</p>
          </header>
          <section>
            <h3 className="ax-title-22">01 상품 기획과 브랜드</h3>
            <dl className="ax-document-fields">{productFields.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}</dl>
          </section>
          <section>
            <h3 className="ax-title-22">02 홍보 및 SNS 초안</h3>
            <p>나의 일상에 머무는 작은 쉼, 결온을 소개해요.</p>
            <p>은은하고 잔잔한 향으로 일상에 나만의 분위기를 더해보세요.</p>
            <p>당신의 하루에는 어떤 향이 어울리나요?</p>
            <p className="ax-document-meta">#향수 #시그니처향 #일상의쉼 #나만의향</p>
          </section>
          <section>
            <h3 className="ax-title-22">03 판매·제작 계획</h3>
            <dl className="ax-document-fields">{sampleNumbers.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}</dl>
          </section>
          <section>
            <h3 className="ax-title-22">04 최종 확인</h3>
            <p>실제 제품 정보·사진, 출고일·배송 정책, 판매자·정산 정보를 최종 확인합니다.</p>
          </section>
          <p className="ax-caption-12 ax-document-meta">AX Studio · 시연용 문서 미리보기</p>
        </article>
      </main>
    </DocumentWorkspace>
  );
}
