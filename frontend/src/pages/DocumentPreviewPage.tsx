import { DesignNode, DesignText } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { DocumentWorkspace } from '../features/project-results/DocumentWorkspace';

export type DocumentPreviewPageState = 'document_preview';

const sampleNumbers = [
  ['판매 가격', '24,000', '원'],
  ['제작 수량', '100', '개'],
  ['예상 판매 수량', '80', '개'],
  ['예상 손익', '424,000', '원'],
  ['손익분기 판매량', '62', '개'],
];

export default function DocumentPreviewPage() {
  return (
    <DocumentWorkspace screen="document_preview">
      <h1 className="ax-71a4d78f50 ax-document-tool-title">판매 준비서 미리보기</h1>
      <DesignNode className="ax-5fc0b381e1 ax-document-toolbar" data-name="문서 도구">
        <ActionButton
          as="link" href="/document"
          className="ax-2e9f829509" data-name="AX/Secondary" labelClassName="ax-6239bf3b4c"
          label="결과물 목록으로" interaction={{ type: 'navigate', screen: 'document' }}
        />
        <ActionButton
          as="link" href="/document_export"
          className="ax-ecd866f1bd" data-name="AX/Primary" labelClassName="ax-43043753ae"
          label="내보내기 안내" interaction={{ type: 'navigate', screen: 'document_export' }}
        />
        <p className="ax-document-example-note">시연용 예시 · 현재 프로젝트의 저장 문서가 아니에요</p>
      </DesignNode>
      <DesignNode className="ax-f094807eb5" data-name="스크롤 가능한 문서 보기">
        <DesignNode className="ax-517bb4b62c" data-name="A4 판매 준비서">
          <DesignText className="ax-c201ecaec2">AX STUDIO  /  판매 준비서</DesignText>
          <DesignText className="ax-5283e8473e">결온</DesignText>
          <DesignText className="ax-78e21ade0c">시그니처 향수 50mL · 나의 공간에 머무는 작은 쉼</DesignText>
          <DesignText className="ax-c201ecaec2">01  상품 기획과 브랜드</DesignText>
          <DesignNode className="ax-d1aa85ef0c">
            <DesignText className="ax-2a8bd1889a">상품  향수 50mL · 1병</DesignText>
            <DesignText className="ax-2a8bd1889a">지향점  일상의 작은 쉼</DesignText>
            <DesignText className="ax-2a8bd1889a">소개  잔잔하게 머무는 향으로 일상에 나만의 분위기를 더하는 향수</DesignText>
            <DesignText className="ax-2158fa6ddb">고객  나만의 향과 분위기를 찾는 사람</DesignText>
          </DesignNode>
          <DesignText className="ax-c201ecaec2">02  홍보 및 SNS 초안</DesignText>
          <DesignNode className="ax-f5d21e5e92">
            <DesignText className="ax-2a8bd1889a">나의 일상에 머무는 작은 쉼, 결온을 소개해요.</DesignText>
            <DesignText className="ax-2a8bd1889a">은은하고 잔잔한 향으로 나만의 분위기를 더해보세요.</DesignText>
            <DesignText className="ax-2a8bd1889a">당신의 하루에는 어떤 향이 어울리나요?</DesignText>
            <DesignText className="ax-2158fa6ddb">#향수 #시그니처향 #일상의쉼 #나만의향</DesignText>
          </DesignNode>
          <DesignText className="ax-c201ecaec2">03  판매·제작 계획</DesignText>
          {sampleNumbers.map(([label, value, unit]) => (
            <DesignNode key={label} className="ax-4c9f36e130" data-name={label}>
              <DesignText className="ax-c27f3f3968">{label}</DesignText>
              <DesignText className="ax-7b61e6c435">{value}</DesignText>
              <DesignText className="ax-a565741c86">{unit}</DesignText>
            </DesignNode>
          ))}
          <DesignText className="ax-c201ecaec2">04  최종 확인</DesignText>
          <DesignText className="ax-6d27693b9c">실제 제품 정보·사진, 출고일·배송 정책, 판매자·정산 정보를 최종 확인합니다.</DesignText>
          <DesignText className="ax-78e21ade0c">AX Studio · 시연용 문서 미리보기</DesignText>
        </DesignNode>
      </DesignNode>
    </DocumentWorkspace>
  );
}
