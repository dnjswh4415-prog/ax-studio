// Local-only fixture: not a production entry.
import {createRoot} from 'react-dom/client';import {useState} from 'react';
import StudioFlow from '../src/StudioFlow';import {screenRoutes,type StudioScreen} from '../src/routing';
import {saveInstagramImages,validateInstagramImage,buildInstagramCards} from '../src/instagramStudio';
import photo from '../src/assets/ax-home-hero-photo.png';
const query=new URLSearchParams(location.search),requested=query.get('screen')||'product';
const screen=(requested in screenRoutes?requested:'product') as StudioScreen;
sessionStorage.setItem('ax_user',JSON.stringify({id:900001,name:'시각 검증',email:'visual@example.test'}));
sessionStorage.setItem('ax_access_token','local-visual-fixture');sessionStorage.setItem('ax_active_project_900001','900001');
const blob=await (await fetch(photo)).blob();const image=await validateInstagramImage(new File([blob],'existing-project-photo.png',{type:'image/png'}));
image.id='qa-image';await saveInstagramImages('900001:900001',[image]);
const values={projectName:'프로젝트 레이아웃 검증',projectNameEdited:true,projectDescription:'기존 디자인을 확인하기 위한 테스트 데이터입니다.',
 p1:'완료',p2:'완료',p3:'완료',p4:'완료',p5:'진행 중',brandingExists:'NO',goal:'온라인 펀딩',salesChannel:'펀딩 플랫폼',
 productName:'프로젝트 상품',material:'입력한 소재',productContents:'상품 구성',dimensions:'입력한 크기',usageInstructions:'상품 사용 안내',creativeIntent:'기획 의도',
 targetCustomer:'상품에 관심 있는 고객',useCase:'일상에서 사용',differentiation:'입력한 차별점',brandName:'브랜드 이름',slogan:'사용자가 작성한 브랜드 문구',brandConcept:'A',brandTone:'차분한 톤',
 snsChannel:'인스타그램',snsFormat:'제품 소개 글',snsCount:5,snsGoal:'저장 유도',instagramView:query.get('ig')||'content',
 instagramTitle:'사용자가 작성한 카드 제목',instagramDescription:'상품의 특징을 소개하는 한 줄 설명',instagramCaption:'사용자가 입력한 게시물 캡션입니다. #프로젝트',instagramImageCount:1,
 instagramCards:JSON.stringify(buildInstagramCards({title:'카드 제목',description:'상품 설명',brand:'브랜드 이름',format:'제품 소개 글',goal:'저장 유도',count:5,imageIds:['qa-image']})),
 unitCost:5000,productionQuantity:100,expectedSales:80,unitPrice:15000,shippingCost:3000,shippingCharged:3000,fixedCost:50000,salesFeePercent:5,
 storyTitle:'상품 소개 제목',storyBody:'입력한 상품과 브랜드 이야기를 소개합니다.',productionMethod:'직접 제작',dailyCapacity:10,bufferDays:3,packingDays:2,sampleQuantity:2,defectQuantity:2};
function Fixture(){const[current,setCurrent]=useState(screen);return <StudioFlow initialScreen={screen} screen={current} initialValues={values} onScreenChange={setCurrent} draftKey="visual-qa-only"/>;}
createRoot(document.getElementById('root')!).render(<Fixture/>);
