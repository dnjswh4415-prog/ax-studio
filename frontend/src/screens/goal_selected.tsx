import { DesignNode, DesignLink, DesignText } from "../interaction";
import img from "../assets/17a9103b-1b18-4a3e-bdd7-c2b4f19038b0.svg";
import img1 from "../assets/f26135fa-ee59-4d9b-a8b9-87e074d9f549.svg";
import imgH2DSvgUse0 from "../assets/8622edf1-34c7-40f0-a827-d836d5881a7c.svg";
import imgH2DSvgUse1 from "../assets/86036d1e-a4f0-4b74-8b6a-7ff9f50922fb.svg";
import imgIcon from "../assets/f5bb5f5a-6292-4dc6-8265-28a8a8b2c81c.svg";
import imgIcon1 from "../assets/e364454f-ca29-4f91-b60e-bc50f5f65fa7.svg";
import imgIcon2 from "../assets/54875924-242a-477a-a8f2-cd5fa74ef4f3.svg";

function AxEntry({ className }: { className?: string }) {
  return (
    <DesignNode className={className || "ax-7d7b40be19"} data-node-id="2347:779" data-name="AX/Entry/단계 안내">
      <DesignNode className="ax-4a2e0b76b7" data-node-id="2347:780" data-name="브랜드">
        <DesignText className="ax-3232de041c" data-node-id="2347:781">
          AX Studio
        </DesignText>
        <DesignText className="ax-0d10cc7270" data-node-id="2347:782">
          아이디어가 판매가 되는 곳
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-c62eb102c0" data-node-id="2347:783" data-name="설정 안내">
        <DesignText className="ax-b57db3d7a6" data-node-id="2347:784">
          GETTING STARTED
        </DesignText>
        <DesignText className="ax-16bfee4083" data-node-id="2347:785">
          첫 프로젝트 준비
        </DesignText>
        <DesignNode className="ax-05575d8a0a" data-node-id="2347:786">
          <DesignText className="ax-09bad8ae92">지금 필요한 준비부터</DesignText>
          <DesignText className="ax-de11d56259">하나씩 시작해보세요.</DesignText>
        </DesignNode>
      </DesignNode>
      <DesignNode className="ax-70c54a826f" data-node-id="2347:787" data-name="단계 1">
        <DesignText className="ax-03c9f032d6" data-node-id="2347:788">{`01  목표 선택`}</DesignText>
        <DesignText className="ax-9602762a9b" data-node-id="2347:789">
          원하는 결과 정하기
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-c698ebbf03" data-node-id="2347:790" data-name="단계 2">
        <DesignText className="ax-dd6ff9cd90" data-node-id="2347:791">{`02  판매 방식`}</DesignText>
        <DesignText className="ax-472a85fcba" data-node-id="2347:792">
          판매 경로 살펴보기
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-c698ebbf03" data-node-id="2347:793" data-name="단계 3">
        <DesignText className="ax-dd6ff9cd90" data-node-id="2347:794">{`03  준비 상태`}</DesignText>
        <DesignText className="ax-472a85fcba" data-node-id="2347:795">
          가진 자료와 일정 확인
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-0e2af8b1db" data-node-id="2347:796" data-name="Spacer" />
      <DesignNode className="ax-9380b7d916" data-node-id="2347:797">
        <DesignText className="ax-09bad8ae92">선택한 내용에 맞춰</DesignText>
        <DesignText className="ax-de11d56259">준비 과정을 안내해요.</DesignText>
      </DesignNode>
    </DesignNode>
  );
}

export default function Component0005GoalSelected() {
  return (
    <DesignNode className="ax-ce8548a1b5" data-node-id="2262:1269" data-name="00-05 · goal_selected / 온라인 판매 준비">
      <DesignNode className="ax-ec7b56e0ed" data-node-id="2262:1270" data-name="Global header">
        <DesignText className="ax-01066d4ff1" data-node-id="2262:1271">
          첫 프로젝트 준비
        </DesignText>
        <DesignText className="ax-4a85757d14" data-node-id="2262:1272">
          목표를 정하고, 준비 과정을 시작해요.
        </DesignText>
        <DesignNode className="ax-e6df412419" data-node-id="2262:1273" data-name="Spacer" />
      </DesignNode>
      <DesignNode className="ax-1c200f3fba" data-node-id="2262:1274" data-name="Entry layout">
        <DesignNode className="ax-d5fbb07feb" data-node-id="2348:858" data-name="Page 3 / Main">
          <DesignNode className="ax-b2a94d002b" data-node-id="2262:1279" data-name="Form">
            <DesignText className="ax-ad21bffdc6" data-node-id="2262:1280">
              온라인 판매를 준비할게요
            </DesignText>
            <DesignText className="ax-216250791d" data-node-id="2262:1281">
              상품 기획부터 수익 계산, 온라인 판매·펀딩·입점 준비까지 한 프로젝트에서 이어갑니다.
            </DesignText>
            <DesignNode className="ax-e3e85de2ed" data-node-id="2348:899" data-name="선택 카드 / 2열">
              <DesignNode className="ax-d2a14255ea" data-node-id="2262:1282" data-name="action|{'to':'goal_selected'}">
                <DesignNode className="ax-35fd2e8ed5" data-node-id="2353:1146" data-name="선택 카드 / 제목과 상태">
                  <DesignText className="ax-baeb1b6ae8" data-node-id="2262:1283">
                    온라인 판매
                  </DesignText>
                  <DesignNode className="ax-8a7b794c07" data-node-id="2353:1147" data-name="선택됨 / 라디오">
                    <img alt="" className="ax-511e8f31d4" src={img} />
                  </DesignNode>
                </DesignNode>
                <DesignText className="ax-7615bb8c75" data-node-id="2262:1284">
                  작품을 상품으로 소개하고 판매할 준비를 해요.
                </DesignText>
              </DesignNode>
              <DesignNode className="ax-6d4b41f5fe" data-node-id="2262:1285" data-name="action|{'to':'brand_goal'}">
                <DesignNode className="ax-35fd2e8ed5" data-node-id="2353:1149" data-name="선택 카드 / 제목과 상태">
                  <DesignText className="ax-738630748c" data-node-id="2262:1286">
                    브랜드 정리
                  </DesignText>
                  <DesignNode className="ax-8a7b794c07" data-node-id="2353:1150" data-name="선택 안 됨 / 라디오">
                    <img alt="" className="ax-511e8f31d4" src={img1} />
                  </DesignNode>
                </DesignNode>
                <DesignText className="ax-7615bb8c75" data-node-id="2262:1287">
                  브랜드 방향과 메시지를 정리해요.
                </DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-a619346b1e" data-node-id="2262:1288" data-name="Demo / 선택한 목표로 준비할 일">
              <DesignText className="ax-e0525831a7" data-node-id="2262:1289">
                선택한 목표로 준비할 일
              </DesignText>
              <DesignNode className="ax-b75c7060ee" data-node-id="2262:1290">
                <DesignText className="ax-7519be8e79">상품·브랜드·판매 가격·제작 일정을 정리해요.</DesignText>
                <DesignText className="ax-95907800fd">완성한 자료는 온라인 판매, 펀딩, 오프라인 판매용으로 이어서 활용해요.</DesignText>
              </DesignNode>
            </DesignNode>
            <DesignLink className="ax-76ecfb9354" data-node-id="2262:1291" data-name="action|{'to':'channel'}">
              <DesignText className="ax-90be9f2678" data-node-id="I2262:1291;2:24">
                판매 방식 선택하기
              </DesignText>
            </DesignLink>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-862ba58944" data-node-id="2348:878" data-name="Page 3 / Coach area">
          <DesignNode className="ax-9db9e0cc7c" data-node-id="2358:2032" data-name="AX/Entry/AX 코치">
            <DesignNode className="ax-92197a2772" data-node-id="I2358:2032;2356:1140" data-name="Container">
              <DesignNode className="ax-4746d34200" data-node-id="I2358:2032;2356:1141" data-name="Container">
                <DesignNode className="ax-0bea5f9a8c" data-node-id="I2358:2032;2356:1142" data-name="Text">
                  <DesignNode className="ax-875fe17393" data-node-id="I2358:2032;2356:1143" data-name="Icon">
                    <DesignNode className="ax-654ae79f01" data-node-id="I2358:2032;2356:1144" data-name="h2d-svg-use-0">
                      <img alt="" className="ax-511e8f31d4" src={imgH2DSvgUse0} />
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-c2745dd137" data-node-id="I2358:2032;2356:1146" data-name="Text" />
                </DesignNode>
                <DesignNode className="ax-c5a514e15c" data-node-id="I2358:2032;2356:1147" data-name="Container">
                  <DesignNode className="ax-7228aa45e0" data-node-id="I2358:2032;2356:1148" data-name="Bold Text">
                    <DesignText className="ax-1e1f58c014" data-node-id="I2358:2032;2356:1149">
                      AX 코치
                    </DesignText>
                  </DesignNode>
                  <DesignNode className="ax-0c411f3d00" data-node-id="I2358:2032;2356:1150" data-name="Small:margin">
                    <DesignNode className="ax-4896b267b1" data-node-id="I2358:2032;2356:1151" data-name="Small">
                      <DesignNode className="ax-1d57946c6e" data-node-id="I2358:2032;2356:1152" data-name="Italic Text" />
                      <DesignText className="ax-9ffc9bb5f4" data-node-id="I2358:2032;2356:1153">
                        준비 정보 반영 중
                      </DesignText>
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-76ec302455" data-node-id="I2358:2032;2356:1154" data-name="Text">
                <DesignText className="ax-0a6d502e58" data-node-id="I2358:2032;2356:1155">
                  대화 예시
                </DesignText>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-0b3441bf47" data-node-id="I2358:2032;2356:1156" data-name="Container:margin">
              <DesignNode className="ax-e641fedabf" data-node-id="I2358:2032;2356:1157" data-name="Container">
                <DesignNode className="ax-3a55158d39" data-node-id="I2358:2032;2356:1158" data-name="Container">
                  <DesignText className="ax-43169e4c7b" data-node-id="I2358:2032;2356:1159">
                    지금 준비하는 일
                  </DesignText>
                  <DesignText className="ax-940630ac70" data-node-id="I2358:2032;2356:1160">
                    첫 프로젝트 준비
                  </DesignText>
                </DesignNode>
                <DesignNode className="ax-c6acf2e3fa" data-node-id="I2358:2032;2356:1161" data-name="Container:margin">
                  <DesignNode className="ax-11e5cb950a" data-node-id="I2358:2032;2356:1162" data-name="Container">
                    <DesignNode className="ax-29c6d498da" data-node-id="I2358:2032;2356:1163" data-name="Text" />
                    <DesignNode className="ax-816d00b75a" data-node-id="I2358:2032;2356:1164" data-name="Bold Text">
                      <DesignText className="ax-62c73b26ae" data-node-id="I2358:2032;2356:1165">
                        프로젝트 목표 선택
                      </DesignText>
                    </DesignNode>
                    <DesignNode className="ax-2ba9317a47" data-node-id="I2358:2032;2356:1166" data-name="Text:align">
                      <DesignNode className="ax-f7db9c7893" data-node-id="I2358:2032;2356:1167" data-name="Text">
                        <DesignText className="ax-22f2b14ef9" data-node-id="I2358:2032;2356:1168">
                          진행 중
                        </DesignText>
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-e4d9698fbd" data-node-id="I2358:2032;2356:1169" data-name="Container">
              <DesignNode className="ax-31a01d2109" data-node-id="I2358:2032;2356:1170" data-name="Container:margin">
                <DesignNode className="ax-b78064d329" data-node-id="I2358:2032;2356:1171" data-name="Container">
                  <DesignNode className="ax-1c0a5be244" data-node-id="I2358:2032;2356:1172">
                    <DesignText className="ax-4cce5c8f2c">내 작품의 첫 판매를</DesignText>
                    <DesignText className="ax-5009bb455e">함께 준비하고 싶어요.</DesignText>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-44730ddabf" data-node-id="I2358:2032;2356:1173" data-name="Container">
                <DesignNode className="ax-9d4bfa1d93" data-node-id="I2358:2032;2356:1174" data-name="Container">
                  <DesignNode className="ax-decc1142c4" data-node-id="I2358:2032;2356:1175" data-name="Text">
                    <DesignNode className="ax-d992d72edf" data-node-id="I2358:2032;2356:1176" data-name="Icon">
                      <DesignNode className="ax-28c5111f19" data-node-id="I2358:2032;2356:1177" data-name="h2d-svg-use-0">
                        <img alt="" className="ax-511e8f31d4" src={imgH2DSvgUse1} />
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-bc34a34672" data-node-id="I2358:2032;2356:1179" data-name="Bold Text">
                    <DesignText className="ax-84325b918b" data-node-id="I2358:2032;2356:1180">
                      AX 코치
                    </DesignText>
                  </DesignNode>
                </DesignNode>
                <DesignNode className="ax-14d275c818" data-node-id="I2358:2032;2356:1181" data-name="Container">
                  <DesignNode className="ax-ff9b4a07ab" data-node-id="I2358:2032;2356:1182" data-name="Heading 3">
                    <DesignText className="ax-6b979123bc" data-node-id="I2358:2032;2356:1183">
                      첫 판매를 위한 목표를 정해보세요
                    </DesignText>
                  </DesignNode>
                  <DesignNode className="ax-8bdb69e160" data-node-id="I2358:2032;2356:1184" data-name="Paragraph">
                    <DesignNode className="ax-8d28998daf" data-node-id="I2358:2032;2356:1185">
                      <DesignText className="ax-4cce5c8f2c">온라인 판매를 선택하면 상품과 브랜드를 정리하고</DesignText>
                      <DesignText className="ax-5009bb455e">홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.</DesignText>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-2b0be972ae" data-node-id="I2358:2032;2356:1186" data-name="Container:margin">
                    <DesignNode className="ax-543561a650" data-node-id="I2358:2032;2356:1187" data-name="Container">
                      <DesignNode className="ax-278281733c" data-node-id="I2358:2032;2356:1188" data-name="Container">
                        <DesignNode className="ax-9ea96ca78c" data-node-id="I2358:2032;2356:1189" data-name="Small">
                          <DesignText className="ax-0834561884" data-node-id="I2358:2032;2356:1190">
                            추천 시작
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-36548bf908" data-node-id="I2358:2032;2356:1191" data-name="Bold Text">
                          <DesignText className="ax-46630ab4af" data-node-id="I2358:2032;2356:1192">
                            온라인 판매
                          </DesignText>
                        </DesignNode>
                        <DesignNode className="ax-3a23b11ee5" data-node-id="I2358:2032;2356:1193" data-name="Text">
                          <DesignText className="ax-5b0c9f5622" data-node-id="I2358:2032;2356:1194">
                            상품 · 브랜드 · 판매 준비
                          </DesignText>
                        </DesignNode>
                      </DesignNode>
                      <DesignNode className="ax-eea2dd291a" data-node-id="I2358:2032;2356:1195" data-name="Button">
                        <DesignText className="ax-50001547ba" data-node-id="I2358:2032;2356:1196">
                          적용하기
                        </DesignText>
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                  <DesignNode className="ax-69a72745f5" data-node-id="I2358:2032;2356:1197" data-name="Container">
                    <DesignNode className="ax-2e6900ebac" data-node-id="I2358:2032;2356:1198" data-name="Button - 코치 답변 복사">
                      <DesignNode className="ax-8e152fa725" data-node-id="I2358:2032;2356:1199" data-name="Icon">
                        <img alt="" className="ax-511e8f31d4" src={imgIcon} />
                      </DesignNode>
                    </DesignNode>
                    <DesignNode className="ax-2e6900ebac" data-node-id="I2358:2032;2356:1202" data-name="Button - 답변이 도움이 돼요">
                      <DesignNode className="ax-8e152fa725" data-node-id="I2358:2032;2356:1203" data-name="Icon">
                        <img alt="" className="ax-511e8f31d4" src={imgIcon1} />
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-50ba4c608d" data-node-id="I2358:2032;2356:1205" data-name="Container">
              <DesignNode className="ax-0e667761b8" data-node-id="I2358:2032;2356:1206" data-name="Button">
                <DesignText className="ax-790f0d01c2" data-node-id="I2358:2032;2356:1207">
                  추천 질문 접기
                </DesignText>
                <DesignNode className="ax-4db558c411" data-node-id="I2358:2032;2356:1208" data-name="Text">
                  <DesignText className="ax-00afca1e6b" data-node-id="I2358:2032;2356:1209">
                    ⌃
                  </DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-7e795e96fb" data-node-id="I2358:2032;2356:1210" data-name="Container">
                <DesignNode className="ax-599e8db05f" data-node-id="I2358:2032;2356:1211" data-name="Button">
                  <DesignText className="ax-4be4f784a6" data-node-id="I2358:2032;2356:1212">
                    추천 이유를 더 알고 싶어요
                  </DesignText>
                </DesignNode>
                <DesignNode className="ax-599e8db05f" data-node-id="I2358:2032;2356:1213" data-name="Button">
                  <DesignText className="ax-4be4f784a6" data-node-id="I2358:2032;2356:1214">
                    무엇을 준비하면 좋을까요?
                  </DesignText>
                </DesignNode>
              </DesignNode>
              <DesignNode className="ax-937a528600" data-node-id="I2358:2032;2356:1215" data-name="Form:margin">
                <DesignNode className="ax-ddcd553642" data-node-id="I2358:2032;2356:1216" data-name="Form">
                  <DesignNode className="ax-e428e036e3" data-node-id="I2358:2032;2356:1217" data-name="Text Area - AX 코치에게 질문">
                    <DesignText className="ax-8e1a6c02ee" data-node-id="I2358:2032;2356:1218">
                      AX 코치에게 무엇이든 물어보세요
                    </DesignText>
                  </DesignNode>
                  <DesignNode className="ax-97b15237e0" data-node-id="I2358:2032;2356:1219" data-name="Container">
                    <DesignNode className="ax-691b4b5b95" data-node-id="I2358:2032;2356:1220" data-name="Text">
                      <DesignText className="ax-c030c0673a" data-node-id="I2358:2032;2356:1221">
                        목표 설정
                      </DesignText>
                    </DesignNode>
                    <DesignNode className="ax-6e8cd74846" data-node-id="I2358:2032;2356:1222" data-name="Button - 질문 보내기">
                      <DesignNode className="ax-047b8f94d8" data-node-id="I2358:2032;2356:1223" data-name="Icon">
                        <img alt="" className="ax-511e8f31d4" src={imgIcon2} />
                      </DesignNode>
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <AxEntry className="ax-0b76cee3c9" />
    </DesignNode>
  );
}