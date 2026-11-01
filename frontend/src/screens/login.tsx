import { DesignNode, DesignLink, DesignText } from "../interaction";
import imgFrame from "../assets/e019e8b2-f004-49ac-8b90-cae4b64f9221.svg";
import imgFrame1 from "../assets/ba72d4fb-ee35-49fe-93e1-a951a76b161a.svg";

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

export default function Component0001Login() {
  return (
    <DesignNode className="ax-eedaf94875" data-node-id="2262:1156" data-name="00-01 · login / 로그인">
      <DesignNode className="ax-651659cd4e" data-node-id="2262:1157" data-name="Global header">
        <DesignNode className="ax-10643aeb43" data-node-id="2288:766" data-name="B / AX mark">
          <DesignText className="ax-4b33b6599b" data-node-id="2288:767">
            AX
          </DesignText>
        </DesignNode>
        <DesignText className="ax-01066d4ff1" data-node-id="2262:1158">
          AX Studio
        </DesignText>
        <DesignText className="ax-4a85757d14" data-node-id="2262:1159">
          창작의 다음을 함께
        </DesignText>
        <DesignNode className="ax-e6df412419" data-node-id="2262:1160" data-name="Spacer" />
      </DesignNode>
      <DesignNode className="ax-047a72568a" data-node-id="2284:762" data-name="Entry layout">
        <AxEntry className="ax-37379a227f" />
        <DesignNode className="ax-6989260a8f" data-node-id="2284:763" data-name="B / 인증 카드">
          <DesignNode className="ax-c6f2ddefcd" data-node-id="2284:764" data-name="Heading">
            <DesignText className="ax-8c54f03107" data-node-id="2284:765">
              로그인
            </DesignText>
            <DesignText className="ax-74a0a40f2f" data-node-id="2284:766">
              AX Studio에 로그인하세요.
            </DesignText>
          </DesignNode>
          <DesignNode className="ax-950c95ba2c" data-node-id="2284:767" data-name="B / 입력 항목">
            <DesignNode className="ax-34586238d9" data-node-id="2284:768" data-name="Field / 이메일">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:769">
                이메일
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:770" data-name="Input row / 이메일">
                <DesignNode className="ax-ea96a14fd5" data-node-id="2284:771" data-name="Input / 이메일">
                  <DesignText className="ax-44b5766cb4" data-node-id="2284:772">
                    example@email.com
                  </DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className="ax-34586238d9" data-node-id="2284:773" data-name="Field / 비밀번호">
              <DesignText className="ax-5bfe870d5f" data-node-id="2284:774">
                비밀번호
              </DesignText>
              <DesignNode className="ax-483fab64cb" data-node-id="2284:775" data-name="Input row / 비밀번호">
                <DesignNode className="ax-8d10e49c74" data-node-id="2284:776" data-name="Input / 비밀번호">
                  <DesignText className="ax-8724231cf3" data-node-id="2284:777">
                    비밀번호를 입력해주세요
                  </DesignText>
                  <DesignLink className="ax-7edf77fec4" data-node-id="2284:778" data-name="비밀번호 보기">
                    <DesignNode className="ax-50e06d8126" data-node-id="2284:779" data-name="Frame">
                      <img alt="" className="ax-511e8f31d4" src={imgFrame} />
                    </DesignNode>
                  </DesignLink>
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
          <DesignNode className="ax-c1e2beb19e" data-node-id="2284:783" data-name="로그인 옵션">
            <DesignNode className="ax-8eb42f0f1b" data-node-id="2293:776" data-name="B / 로그인 유지 선택">
              <button className="ax-8186a973ee" data-node-id="2284:784">
                <DesignText className="ax-95907800fd">☐ 로그인 상태 유지</DesignText>
              </button>
            </DesignNode>
            <DesignNode className="ax-78d0bcaaf0" data-node-id="2284:785" data-name="Spacer" />
            <DesignLink className="ax-e227ce42ae" data-node-id="2284:786">
              <DesignText className="ax-95907800fd">비밀번호를 잊으셨나요?</DesignText>
            </DesignLink>
          </DesignNode>
          <DesignLink className="ax-e6ccb19303" data-node-id="2284:788" data-name="B / 로그인">
            <DesignText className="ax-8135be94f4" data-node-id="I2284:788;2:24">
              로그인
            </DesignText>
          </DesignLink>
          <DesignNode className="ax-027fa9e2ca" data-node-id="2284:791" data-name="Social divider">
            <DesignNode className="ax-ece4cc37b0" data-node-id="2284:792" data-name="Divider" />
            <DesignText className="ax-46b370b822" data-node-id="2284:793">
              또는
            </DesignText>
            <DesignNode className="ax-ece4cc37b0" data-node-id="2284:794" data-name="Divider" />
          </DesignNode>
          <DesignNode className="ax-612d4e274b" data-node-id="2284:795" data-name="소셜 로그인">
            <DesignNode className="ax-0a34b06f00" data-node-id="2295:766" data-name="B / 카카오 로그인">
              <DesignLink className="ax-34a4ac0c78" data-node-id="2284:796" data-name="B / ●  카카오로 로그인">
                <DesignText className="ax-a56811c848" data-node-id="I2284:796;2:26">
                  카카오로 로그인
                </DesignText>
              </DesignLink>
              <DesignLink className="ax-4874cb9241" data-node-id="2295:767" data-name="Frame">
                <img alt="" className="ax-511e8f31d4" src={imgFrame1} />
              </DesignLink>
            </DesignNode>
            <DesignLink className="ax-e00d417bde" data-node-id="2284:799" data-name="B / N  네이버 로그인">
              <DesignText className="ax-e9bd1eab7d" data-node-id="I2284:799;2:26">{`N  네이버 로그인`}</DesignText>
            </DesignLink>
          </DesignNode>
          <DesignNode className="ax-1f54f3f366" data-node-id="2284:802" data-name="회원가입 링크">
            <DesignText className="ax-63882b606a" data-node-id="2284:803">
              아직 계정이 없으신가요?
            </DesignText>
            <DesignLink className="ax-e3414179b6" data-node-id="2284:804">
              <DesignText className="ax-95907800fd">회원가입</DesignText>
            </DesignLink>
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}