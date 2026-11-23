import type { StudioContextValue } from './interaction';

export function requestInstagramCaptionCoaching(studio: StudioContextValue | null): void {
  if (!studio?.chat?.projectId) {
    studio?.notice('프로젝트를 연 뒤 AX 코치를 이용해 주세요.');
    return;
  }
  const question = '현재 Instagram 캡션을 다시 써 주세요. 현재 페이지의 제목·설명·카드 내용과 프로젝트의 상품·브랜딩 정보를 참고해 문제점과 개선 이유를 설명하고, 바로 사용할 수 있는 캡션 수정안과 해시태그를 제안해 주세요. 선택한 홍보 형식과 목표를 반영하고, 저장된 정보에 없는 제품 특징이나 효과는 만들지 마세요. 캡션이 비어 있다면 확인된 정보로 초안을 제안해 주세요. 기존 작성 내용은 변경하지 말고 채팅에서 코칭해 주세요.';
  studio.setValue('coachQuestion', question);
  studio.chat.setOpen(true);
  if (!studio.chat.ready || studio.chat.loading || studio.chat.pending) {
    studio.notice('AX 채팅에 수정 질문을 준비했어요. 대화 로딩이나 답변이 끝나면 전송해 주세요.');
    return;
  }
  studio.action('askCoach', { coachQuestion: question });
}
