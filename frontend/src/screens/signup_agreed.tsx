import { DesignNode, DesignLink, DesignText } from "../interaction";
import imgFrame from "../assets/2c3d4b06-2b1b-4122-a43c-561531aa2b6c.svg";

function AxEntry({ className }: { className?: string }) {
  return (
    <DesignNode className={className || "ax-333d0a85f0"} data-node-id="2347:798" data-name="AX/Entry/인증 소개">
      <DesignText className="ax-9d03d554f0" data-node-id="2347:799">
        YOUR NEXT CHAPTER
      </DesignText>
      <DesignNode className="ax-3e6c3f338c" data-node-id="2347:800">
        <DesignText className="ax-09bad8ae92">작품의 다음을,</DesignText>
        <DesignText className="ax-de11d56259">함께 준비해요.</DesignText>
      </DesignNode>
      <DesignNode className="ax-d9faf854ef" data-node-id="2347:801">
        <DesignText className="ax-09bad8ae92">좋은 아이디어가 첫 판매로 이어질 수 있도록.</DesignText>
        <DesignText className="ax-de11d56259">AX Studio가 준비 과정을 함께 정리해요.</DesignText>
      </DesignNode>
      <DesignNode className="ax-4138adc065" data-node-id="2347:802" data-name="Spacer" />
      <DesignNode className="ax-293083caf7" data-node-id="2347:803" data-name="소개 01">
        <DesignText className="ax-606c805ff4" data-node-id="2347:804">{`01   목표를 정하고`}</DesignText>
        <DesignText className="ax-c7eb0d700f" data-node-id="2347:805">
          지금 만들고 싶은 결과부터 선택해요.
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-293083caf7" data-node-id="2347:806" data-name="소개 02">
        <DesignText className="ax-606c805ff4" data-node-id="2347:807">{`02   필요한 일을 정리하고`}</DesignText>
        <DesignText className="ax-c7eb0d700f" data-node-id="2347:808">
          상품·브랜드·홍보·판매 준비를 이어가요.
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-293083caf7" data-node-id="2347:809" data-name="소개 03">
        <DesignText className="ax-606c805ff4" data-node-id="2347:810">{`03   하나씩 완성해요`}</DesignText>
        <DesignText className="ax-c7eb0d700f" data-node-id="2347:811">
          AX 코치와 다음 행동을 확인해요.
        </DesignText>
      </DesignNode>
      <DesignText className="ax-71f7206584" data-node-id="2347:812">
        아이디어가 판매가 되는 곳 · AX Studio
      </DesignText>
    </DesignNode>
  );
}

export default function Component0003SignupAgreed() {
  return (
    <DesignNode className="ax-eedaf94875" data-node-id="2262:1217" data-name="00-03 · signup_agreed / 약관 동의">
      <DesignNode className="ax-651659cd4e" data-node-id="2262:1218" data-name="Global header">
        <DesignNode className="ax-10643aeb43" data-node-id="2288:770" data-name="B / AX mark">
          <DesignText className="ax-4b33b6599b" data-node-id="2288:771">
            AX
          </DesignText>
        </DesignNode>
        <DesignText className="ax-01066d4ff1" data-node-id="2262:1219">
          AX Studio
        </DesignText>
        <DesignText className="ax-4a85757d14" data-node-id="2262:1220">
          창작의 다음을 함께
        </DesignText>
        <DesignNode className="ax-e6df412419" data-node-id="2262:1221" data-name="Spacer" />
      </DesignNode>
      <DesignNode className="ax-047a72568a" data-node-id="2284:861" data-name="Entry layout">
        <AxEntry className="ax-37379a227f" />
        <DesignNode className="ax-6989260a8f" data-node-id="2284:862" data-name="B / 인증 카드">
          <DesignNode className="ax-c6f2ddefcd" data-node-id="2284:863" data-name="Heading">
            <DesignText className="ax-8c54f03107" data-node-id="2284:864">
              회원가입
            </DesignText>
            <DesignText className="ax-74a0a40f2f" data-node-id="2284:865">
              창작의 다음 과정을 함께 시작해보세요.
            </DesignText>
          </DesignNode>
          <DesignNode className="ax-950c95ba2c" data-node-id="2284:866" data-name="B / 입력 항목">
            <DesignNode className="ax-34586238d9" data-node-id="2284:867" data-name="Field / 이름">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:868">
                이름
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:869" data-name="Input row / 이름">
                <DesignNode className="ax-ea96a14fd5" data-node-id="2284:870" data-name="Input / 이름">
                  <DesignText className="ax-44b5766cb4" data-node-id="2284:871">
                    이름을 입력해주세요
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:872" data-name="Field / 이메일">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:873">
                이메일
              </DesignText>
              <DesignNode className="ax-06c731fcc6" data-node-id="2284:874" data-name="Input row / 이메일">
                <DesignNode className="ax-954d09a53e" data-node-id="2284:875" data-name="Input / 이메일">
                  <DesignText className="ax-144f3e6fc3" data-node-id="2284:876">
                    example@email.com
                  </DesignText>
                </DesignNode>
                <button className="ax-0aba1a4ec1" data-node-id="2284:877" data-name="B / 중복확인">
                  <DesignText className="ax-c5455b0015" data-node-id="I2284:877;2:26">
                    중복확인
                  </DesignText>
                </button>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:879" data-name="Field / 비밀번호">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:880">
                비밀번호
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:881" data-name="Input row / 비밀번호">
                <DesignNode className="ax-8d10e49c74" data-node-id="2284:882" data-name="Input / 비밀번호">
                  <DesignText className="ax-8724231cf3" data-node-id="2284:883">
                    비밀번호를 입력해주세요
                  </DesignText>
                  <DesignNode className="ax-48bb287e1d" data-node-id="2284:884" data-name="비밀번호 보기">
                    <DesignNode className="ax-50e06d8126" data-node-id="2284:885" data-name="Frame">
                      <img alt="" className="ax-511e8f31d4" src={imgFrame} />
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:889" data-name="Field / 비밀번호 확인">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:890">
                비밀번호 확인
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:891" data-name="Input row / 비밀번호 확인">
                <DesignNode className="ax-8d10e49c74" data-node-id="2284:892" data-name="Input / 비밀번호 확인">
                  <DesignText className="ax-8724231cf3" data-node-id="2284:893">
                    비밀번호를 다시 입력해주세요
                  </DesignText>
                  <DesignNode className="ax-48bb287e1d" data-node-id="2284:894" data-name="비밀번호 보기">
                    <DesignNode className="ax-50e06d8126" data-node-id="2284:895" data-name="Frame">
                      <img alt="" className="ax-511e8f31d4" src={imgFrame} />
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:899" data-name="Field / 전화번호">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:900">
                전화번호
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:901" data-name="Input row / 전화번호">
                <DesignNode className="ax-ea96a14fd5" data-node-id="2284:902" data-name="Input / 전화번호">
                  <DesignText className="ax-44b5766cb4" data-node-id="2284:903">
                    01012345678
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
          <DesignLink className="ax-7a689a63b2" data-node-id="2284:904" data-name="개인정보 동의">
            <DesignText className="ax-aff398fe1f" data-node-id="2284:905">
              ☑
            </DesignText>
            <DesignText className="ax-beb1ab02bc" data-node-id="2284:907">
              개인정보 처리방침에 동의합니다. 서비스 이용을 위해 수집되는 개인정보의 수집 및 이용에 동의합니다.
            </DesignText>
          </DesignLink>
          <DesignLink className="ax-e6ccb19303" data-node-id="2284:908" data-name="B / 회원가입">
            <DesignText className="ax-8135be94f4" data-node-id="I2284:908;2:24">
              회원가입
            </DesignText>
          </DesignLink>
          <DesignNode className="ax-1f54f3f366" data-node-id="2284:911" data-name="로그인 링크">
            <DesignText className="ax-63882b606a" data-node-id="2284:912">
              이미 계정이 있으신가요?
            </DesignText>
            <DesignLink className="ax-e3414179b6" data-node-id="2284:913">
              <DesignText className="ax-95907800fd">로그인</DesignText>
            </DesignLink>
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}