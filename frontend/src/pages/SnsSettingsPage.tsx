import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import asset0 from '../assets/5990c711-fda2-43c0-a00d-b90acd4e18d4.svg';
import asset1 from '../assets/3b269b7a-2935-4db0-a945-0fa1cc92e47c.svg';
import asset2 from '../assets/841a3ed9-5336-4c75-8ac9-dae30d478576.svg';
import asset3 from '../assets/31ab3993-ba78-4972-a588-ee3beb120fe8.svg';
import asset4 from '../assets/2c10ec76-4114-467f-a6a6-8b9d42c73334.svg';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  sns_settings: {},
};

export type SnsSettingsPageState = 'sns_settings';

/** One page; exported design snapshots are represented as view states. */
export default function SnsSettingsPage({ variant = 'sns_settings' }: { variant?: string }) {
  const props = views[variant] || views['sns_settings'];
  return (
    <DesignNode
      className="ax-aa5c3b8041"
      data-name="04-03 · sns_settings / 구성·분량·홍보 목적"
      data-node-id="2262:4234"
    >
      <DesignNode className="ax-0fbe10d742" data-name="Body">
        <DesignNode className="ax-e7a8004a97" data-name="Container">
          <DesignNode className="ax-0f9ccdf6f0" data-name="Container">
            <DesignNode className="ax-cdd26ade00" data-name="Main Content">
              <DesignNode className="ax-9ffbb4bcef" data-name="Container">
                <DesignNode className="ax-8650d0fefc" data-name="Text">
                  <DesignText className="ax-bf3ae87194">{'✓'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-75e98c03aa" data-name="Button">
                  <DesignText className="ax-f7690f8c45">{'SNS 선택'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-34fe7853c8" data-name="Text" />
                <DesignNode className="ax-e64f18d8b5" data-name="Button">
                  <DesignNode className="ax-8e5731ab12" data-name="Text">
                    <DesignText className="ax-bfd62689d4">{'2'}</DesignText>
                  </DesignNode>
                  <DesignText className="ax-f14ea2b6f4">{'홍보 형식'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-02a5135cba" data-name="Text" />
                <DesignNode className="ax-87c8974ecc" data-name="Button">
                  <DesignNode className="ax-d977afa4b7" data-name="Text">
                    <DesignText className="ax-c73ece791e">{'3'}</DesignText>
                  </DesignNode>
                  <DesignText className="ax-a2dbb8805b">{'구성·분량'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-7fa0cb1e86" data-name="Text" />
                <DesignNode className="ax-2d18e5e0fd" data-name="Button">
                  <DesignNode className="ax-8e5731ab12" data-name="Text">
                    <DesignText className="ax-bfd62689d4">{'4'}</DesignText>
                  </DesignNode>
                  <DesignText className="ax-f14ea2b6f4">{'결과 확인'}</DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-74059eaaa9" data-name="Container">
                <DesignText className="ax-6e87795a6e">{'네이버 블로그 · 제품 소개 글'}</DesignText>
              </DesignNode>
              <DesignNode className="ax-0d2cd6325a" data-name="Heading 1">
                <DesignText className="ax-c284db5774">{'장수와 메시지를 정해볼까요?'}</DesignText>
              </DesignNode>
              <DesignNode className="ax-b7e9fad15d" data-name="Paragraph">
                <DesignText className="ax-d71c21639c">
                  {'전하고 싶은 이야기의 깊이와, 마지막 장에서 이끌 행동을 선택하세요.'}
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-30e279513a" data-name="Container:margin">
                <DesignNode className="ax-6bcee5d639" data-name="Container">
                  <DesignNode className="ax-56859ed6a2" data-name="Section">
                    <DesignNode className="ax-965901fdbc" data-name="Container">
                      <DesignNode className="ax-4ea34097b4" data-name="Heading 2">
                        <DesignText className="ax-c346ec04cf">{'카드 장수'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-294f40d78d" data-name="Text">
                        <DesignText className="ax-336263d1d3">{'한 가지 선택'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-658757f476" data-name="Paragraph">
                      <DesignText className="ax-0bf3661df9">
                        {'이야기를 얼마나 자세히 전할까요?'}
                      </DesignText>
                    </DesignNode>
                    <DesignNode className="ax-a0d1de2864" data-name="카드 장수:margin">
                      <DesignNode className="ax-a00b319257" data-name="카드 장수">
                        <DesignNode className="ax-9f58be31c0" data-name="Radio Button">
                          <DesignNode className="ax-059bad0e97" data-name="Bold Text">
                            <DesignText className="ax-7bb62c849b">{'3장'}</DesignText>
                          </DesignNode>
                          <DesignNode className="ax-c9a239ccb9" data-name="Small:margin">
                            <DesignText className="ax-2f45a9a8c2">{'핵심만 간결하게'}</DesignText>
                          </DesignNode>
                          <DesignNode className="ax-38d1ef31a5" data-name="Text" />
                        </DesignNode>
                        <DesignNode className="ax-97ac693454" data-name="Radio Button">
                          <DesignNode aria-hidden={true} className="ax-aab5557218" />
                          <DesignNode className="ax-b904efd983" data-name="Bold Text">
                            <DesignText className="ax-da0d18affb">{'5장'}</DesignText>
                          </DesignNode>
                          <DesignNode className="ax-77e0792ee8" data-name="Small:margin">
                            <DesignText className="ax-2f45a9a8c2">
                              {'이야기의 흐름을 담아'}
                            </DesignText>
                          </DesignNode>
                          <DesignNode className="ax-71d8824d4f" data-name="Text">
                            <DesignNode className="ax-d0a6d73f2b" data-name="Text" />
                          </DesignNode>
                          <DesignNode className="ax-45e38718c0" data-name="Text">
                            <DesignText className="ax-5d023c9737">{'추천'}</DesignText>
                          </DesignNode>
                          <DesignNode className="ax-a38e80efde" />
                        </DesignNode>
                        <DesignNode className="ax-86dbbc3b54" data-name="Radio Button">
                          <DesignNode className="ax-671663bd9b" data-name="Bold Text">
                            <DesignText className="ax-7bb62c849b">{'7장'}</DesignText>
                          </DesignNode>
                          <DesignNode className="ax-325f0425bc" data-name="Small:margin">
                            <DesignText className="ax-2f45a9a8c2">
                              {'제품을 더 자세하게'}
                            </DesignText>
                          </DesignNode>
                          <DesignNode className="ax-38d1ef31a5" data-name="Text" />
                        </DesignNode>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-2351f358c6" data-name="Container:margin">
                      <DesignNode className="ax-9b5d63f460" data-name="Container" />
                    </DesignNode>
                    <DesignNode className="ax-d941b21854" data-name="Container">
                      <DesignNode className="ax-9cbc28f6e3" data-name="Heading 2">
                        <DesignText className="ax-c346ec04cf">{'마지막 장의 목표'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-c3186d0fbb" data-name="Text">
                        <DesignText className="ax-336263d1d3">{'한 가지 선택'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-1c0eb43a71" data-name="Paragraph">
                      <DesignText className="ax-0bf3661df9">
                        {'게시물을 본 뒤 어떤 행동을 바라나요?'}
                      </DesignText>
                    </DesignNode>
                    <DesignNode className="ax-1f39bd08e2" data-name="마지막 장의 목표">
                      <DesignNode className="ax-a5113de7fe" data-name="Radio Button">
                        <DesignNode aria-hidden={true} className="ax-aab5557218" />
                        <DesignNode className="ax-a0b75a73d6" data-name="Container">
                          <DesignText className="ax-5c04c980dd">{'저장 유도'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-528e01bfc5" data-name="Small">
                          <DesignText className="ax-eaab54170b">
                            {'다시 보고 싶은 정보로 기억에 남겨요.'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-50afba44d0" data-name="Text">
                          <DesignNode className="ax-4c02232ea2" data-name="Text" />
                        </DesignNode>
                        <DesignNode className="ax-a38e80efde" />
                      </DesignNode>
                      <DesignNode className="ax-080979a0c7" data-name="Radio Button">
                        <DesignNode className="ax-a0b75a73d6" data-name="Container">
                          <DesignText className="ax-123cae5815">{'댓글 참여'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-528e01bfc5" data-name="Small">
                          <DesignText className="ax-eaab54170b">
                            {'질문을 통해 취향과 생각을 나눠요.'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-8289e9fb07" data-name="Text" />
                      </DesignNode>
                      <DesignNode className="ax-dc945c64a7" data-name="Radio Button">
                        <DesignNode className="ax-a0b75a73d6" data-name="Container">
                          <DesignText className="ax-123cae5815">{'상품 보기'}</DesignText>
                        </DesignNode>
                        <DesignNode className="ax-528e01bfc5" data-name="Small">
                          <DesignText className="ax-eaab54170b">
                            {'관심이 제품 탐색으로 이어지게 해요.'}
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-8289e9fb07" data-name="Text" />
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-e0fdf8a415" data-name="Container:margin">
                      <DesignNode className="ax-65adf4d3e3" data-name="Container">
                        <DesignNode className="ax-91fc63bb27" data-name="Icon:margin">
                          <DesignNode className="ax-a42e718b1d" data-name="Icon">
                            <DesignNode className="ax-f33bf5d145" data-name="h2d-svg-use-0">
                              <img alt="" className="ax-511e8f31d4" src={asset0} />
                            </DesignNode>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-d2fdef191a" data-name="Text">
                          <DesignText className="ax-ece1b1b53c">
                            {'선택한 목표에 맞춰 마지막 장의 메시지가 달라져요.'}
                          </DesignText>
                        </DesignNode>
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-20175fe3b1" data-name="Section">
                    <DesignNode className="ax-ef7fe040ef" data-name="Container">
                      <DesignNode className="ax-5baceb2f79" data-name="Heading 2">
                        <DesignText className="ax-c346ec04cf">{'구성 미리보기'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-c5f9c02072" data-name="Text">
                        <DesignText className="ax-d449f2d808">{'예시'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-ef1de821a8" data-name="Container">
                      <DesignNode className="ax-20bd2c7050">
                        <DesignNode className="ax-e859c7b620">
                          <DesignNode
                            className="ax-8bf64e1bd2"
                            style={{
                              backgroundImage:
                                'linear-gradient(98.34010310084726deg, rgba(139, 152, 120, 0.31) 8.4861%, rgba(144, 157, 126, 0.19) 50%, rgba(167, 181, 154, 0.07) 91.514%)',
                            }}
                            data-name="Text"
                          />
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-ef64432784">
                        {'GYEOLON · MOMENT OF REST'}
                      </DesignText>
                      <DesignText className="ax-8e6e19cb71">
                        {'A LITTLE PAUSE, JUST FOR YOU.'}
                      </DesignText>
                      <DesignNode className="ax-d209ca4b44">
                        <DesignNode className="ax-a8de590d2d">
                          <DesignNode className="ax-8e6645ed7a" data-name="향수 병 그래픽">
                            <DesignNode
                              aria-hidden={true}
                              className="ax-c072f33c51"
                              style={{
                                backgroundImage:
                                  'linear-gradient(93.25263448457596deg, rgba(255, 248, 220, 0.61) 3.6706%, rgba(223, 200, 155, 0.555) 38.418%, rgba(185, 141, 76, 0.5) 73.165%, rgba(198, 160, 100, 0.563) 76.06%, rgba(209, 176, 119, 0.625) 78.956%, rgba(224, 199, 147, 0.75) 84.747%, rgba(236, 216, 168, 0.875) 90.538%, rgb(244, 228, 183) 96.329%)',
                              }}
                            />
                            <DesignNode className="ax-c4cd09b68a" data-name="Text" />
                            <DesignNode className="ax-0560e4d932" data-name="Text">
                              <DesignNode className="ax-90a7b2306e">
                                <DesignText className="ax-e83c79e1ef">{'gyeol'}</DesignText>
                                <DesignText className="ax-5bc76cdc1d">{'EAU DE PARFUM'}</DesignText>
                              </DesignNode>
                            </DesignNode>
                            <DesignNode className="ax-4f2e20aa67" />
                          </DesignNode>
                        </DesignNode>
                      </DesignNode>
                      <DesignText className="ax-bb36a4a899">
                        {'나의 순간에 은은하게 머무는 향'}
                      </DesignText>
                      <DesignNode className="ax-7244bab887">
                        <DesignText className="ax-522924dbde">
                          {'나의 공간에 머무는 작은 쉼'}
                        </DesignText>
                        <DesignText className="ax-4f5b4a54fa">{'시그니처 아로마 향수'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-d03894ed99" data-name="Container">
                      <DesignNode className="ax-bd8fba2767" data-name="Text">
                        <DesignText className="ax-2891d7abe9">{'4 / 5장'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-c90dd3fb34" data-name="Container">
                        <DesignNode className="ax-3ff0754752" data-name="Button - 이전 장">
                          <DesignNode className="ax-a4aea8022f" data-name="Icon">
                            <DesignNode className="ax-b2c8aa2916" data-name="h2d-svg-use-0">
                              <img alt="" className="ax-511e8f31d4" src={asset1} />
                            </DesignNode>
                          </DesignNode>
                        </DesignNode>
                        <DesignNode className="ax-f8f04a0329" data-name="Button - 다음 장">
                          <DesignNode className="ax-a4aea8022f" data-name="Icon">
                            <DesignNode className="ax-b2c8aa2916" data-name="h2d-svg-use-0">
                              <img alt="" className="ax-511e8f31d4" src={asset2} />
                            </DesignNode>
                          </DesignNode>
                        </DesignNode>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-f845522167" data-name="Container">
                      <DesignNode className="ax-a6f634d575" data-name="Button - 1장 첫인상 보기">
                        <DesignText className="ax-360b01f513">{'01'}</DesignText>
                      </DesignNode>
                      <DesignNode
                        className="ax-87b2ba806e"
                        data-name="Button - 2장 브랜드 이야기 보기"
                      >
                        <DesignText className="ax-360b01f513">{'02'}</DesignText>
                      </DesignNode>
                      <DesignNode
                        className="ax-840c144e59"
                        data-name="Button - 3장 향의 분위기 보기"
                      >
                        <DesignText className="ax-360b01f513">{'03'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-60dd3f80a9" data-name="Button - 4장 제품 특징 보기">
                        <DesignText className="ax-dc17a048ed">{'04'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-34f091f0e9" data-name="Button - 5장 마무리 보기">
                        <DesignText className="ax-360b01f513">{'05'}</DesignText>
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-98a05e76f1" data-name="Paragraph">
                      <DesignNode className="ax-07b09704eb" data-name="Bold Text">
                        <DesignText className="ax-a605ee87e5">{'4장 · 제품 특징'}</DesignText>
                      </DesignNode>
                      <DesignNode className="ax-78229513a2" data-name="Container">
                        <DesignText className="ax-922216a7e6">
                          {'장별 제목과 이미지는 구성을 이해하기 위한 예시예요.'}
                        </DesignText>
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-787adc7f81" data-name="Footer:margin">
                <DesignNode className="ax-9865b57f97" data-name="Footer">
                  <DesignLink
                    className="ax-40c3ffd8cf"
                    data-name="Button"
                    interaction={{ type: 'previous' }}
                  >
                    <DesignNode className="ax-ca1e7a5cd2" data-name="Icon">
                      <DesignNode className="ax-f33bf5d145" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset3} />
                      </DesignNode>
                    </DesignNode>
                    <DesignText className="ax-20f3dc09d1">{'이전 단계'}</DesignText>
                  </DesignLink>
                  <DesignLink
                    className="ax-86e50039d1"
                    data-name="Button"
                    interaction={{
                      type: 'action',
                      name: 'generateContent',
                      values: { kind: 'sns' },
                    }}
                  >
                    <DesignText className="ax-e032e5614e">{'5장 구성·문구 초안 만들기'}</DesignText>
                    <DesignNode className="ax-901e5fc160" data-name="Icon">
                      <DesignNode className="ax-28c5111f19" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={asset4} />
                      </DesignNode>
                    </DesignNode>
                  </DesignLink>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-eee9ffd32b" data-name="Paragraph" />
            </DesignNode>
            <DesignNode
              className="ax-01e68526a8"
              data-name="Sticky placeholder – Sidebar - AX 코치 대화창"
            />
            <StageProgress variant="sns_channel" />
            <AXCoachPanel variant="sns_settings" />
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="sns_channel" />
    </DesignNode>
  );
}
