import { DesignNode, DesignLink, DesignText } from "../interaction";
import imgFrame from "../assets/b186699d-56d8-496a-a091-f2aedcaeaf83.svg";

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

export default function Component0002Signup() {
  return (
    <DesignNode className="ax-eedaf94875" data-node-id="2262:1185" data-name="00-02 · signup / 회원가입">
      <DesignNode className="ax-651659cd4e" data-node-id="2262:1186" data-name="Global header">
        <DesignNode className="ax-10643aeb43" data-node-id="2288:768" data-name="B / AX mark">
          <DesignText className="ax-4b33b6599b" data-node-id="2288:769">
            AX
          </DesignText>
        </DesignNode>
        <DesignText className="ax-01066d4ff1" data-node-id="2262:1187">
          AX Studio
        </DesignText>
        <DesignText className="ax-4a85757d14" data-node-id="2262:1188">
          창작의 다음을 함께
        </DesignText>
        <DesignNode className="ax-e6df412419" data-node-id="2262:1189" data-name="Spacer" />
      </DesignNode>
      <DesignNode className="ax-047a72568a" data-node-id="2284:806" data-name="Entry layout">
        <AxEntry className="ax-37379a227f" />
        <DesignNode className="ax-6989260a8f" data-node-id="2284:807" data-name="B / 인증 카드">
          <DesignNode className="ax-c6f2ddefcd" data-node-id="2284:808" data-name="Heading">
            <DesignText className="ax-8c54f03107" data-node-id="2284:809">
              회원가입
            </DesignText>
            <DesignText className="ax-74a0a40f2f" data-node-id="2284:810">
              창작의 다음 과정을 함께 시작해보세요.
            </DesignText>
          </DesignNode>
          <DesignNode className="ax-950c95ba2c" data-node-id="2284:811" data-name="B / 입력 항목">
            <DesignNode className="ax-34586238d9" data-node-id="2284:812" data-name="Field / 이름">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:813">
                이름
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:814" data-name="Input row / 이름">
                <DesignNode className="ax-ea96a14fd5" data-node-id="2284:815" data-name="Input / 이름">
                  <DesignText className="ax-44b5766cb4" data-node-id="2284:816">
                    이름을 입력해주세요
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:817" data-name="Field / 이메일">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:818">
                이메일
              </DesignText>
              <DesignNode className="ax-06c731fcc6" data-node-id="2284:819" data-name="Input row / 이메일">
                <DesignNode className="ax-954d09a53e" data-node-id="2284:820" data-name="Input / 이메일">
                  <DesignText className="ax-144f3e6fc3" data-node-id="2284:821">
                    example@email.com
                  </DesignText>
                </DesignNode>
                <button className="ax-0aba1a4ec1" data-node-id="2284:822" data-name="B / 중복확인">
                  <DesignText className="ax-c5455b0015" data-node-id="I2284:822;2:26">
                    중복확인
                  </DesignText>
                </button>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:825" data-name="Field / 비밀번호">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:826">
                비밀번호
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:827" data-name="Input row / 비밀번호">
                <DesignNode className="ax-8d10e49c74" data-node-id="2284:828" data-name="Input / 비밀번호">
                  <DesignText className="ax-8724231cf3" data-node-id="2284:829">
                    비밀번호를 입력해주세요
                  </DesignText>
                  <DesignNode className="ax-48bb287e1d" data-node-id="2284:830" data-name="비밀번호 보기">
                    <DesignNode className="ax-50e06d8126" data-node-id="2284:831" data-name="Frame">
                      <img alt="" className="ax-511e8f31d4" src={imgFrame} />
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:835" data-name="Field / 비밀번호 확인">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:836">
                비밀번호 확인
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:837" data-name="Input row / 비밀번호 확인">
                <DesignNode className="ax-8d10e49c74" data-node-id="2284:838" data-name="Input / 비밀번호 확인">
                  <DesignText className="ax-8724231cf3" data-node-id="2284:839">
                    비밀번호를 다시 입력해주세요
                  </DesignText>
                  <DesignNode className="ax-48bb287e1d" data-node-id="2284:840" data-name="비밀번호 보기">
                    <DesignNode className="ax-50e06d8126" data-node-id="2284:841" data-name="Frame">
                      <img alt="" className="ax-511e8f31d4" src={imgFrame} />
                    </DesignNode>
                  </DesignNode>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:845" data-name="Field / 전화번호">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:846">
                전화번호
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:847" data-name="Input row / 전화번호">
                <DesignNode className="ax-ea96a14fd5" data-node-id="2284:848" data-name="Input / 전화번호">
                  <DesignText className="ax-44b5766cb4" data-node-id="2284:849">
                    01012345678
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
          <DesignLink className="ax-4f87edb3ee" data-node-id="2284:850" data-name="개인정보 동의">
            <DesignText className="ax-1a8c232cd0" data-node-id="2284:851">
              ☐
            </DesignText>
            <DesignText className="ax-844d310cd1" data-node-id="2284:853">
              개인정보 처리방침에 동의합니다. 서비스 이용을 위해 수집되는 개인정보의 수집 및 이용에 동의합니다.
            </DesignText>
          </DesignLink>
          <DesignLink className="ax-e6ccb19303" data-node-id="2284:854" data-name="B / 회원가입">
            <DesignText className="ax-8135be94f4" data-node-id="I2284:854;2:24">
              회원가입
            </DesignText>
          </DesignLink>
          <DesignNode className="ax-1f54f3f366" data-node-id="2284:857" data-name="로그인 링크">
            <DesignText className="ax-63882b606a" data-node-id="2284:858">
              이미 계정이 있으신가요?
            </DesignText>
            <DesignLink className="ax-e3414179b6" data-node-id="2284:859">
              <DesignText className="ax-95907800fd">로그인</DesignText>
            </DesignLink>
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}