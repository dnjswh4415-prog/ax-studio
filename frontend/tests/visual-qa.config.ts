import {defineConfig} from 'vite';
const text='긴 문장에서도 프로젝트의 카드와 이미지, 버튼이 서로 겹치지 않아야 합니다. '.repeat(35)+'https://example.test/'+'a'.repeat(300);
export default defineConfig({server:{host:'127.0.0.1',port:5174,strictPort:true},plugins:[{name:'local-visual-fixtures',configureServer(server){server.middlewares.use((req,res,next)=>{
 if(!req.url?.startsWith('/api/'))return next();const u=req.url;let d:any={},status=200;
 if(u==='/api/ax/projects')d=[{id:900001,title:'프로젝트 레이아웃 검증',status:'IN_PROGRESS',updatedAt:'2026-11-24T10:00:00Z',lastScreen:'product'}];
 else if(u.endsWith('/coach'))d={messages:[{id:1,role:'user',content:'현재 화면에서 무엇을 확인하면 될까요?',createdAt:'2026-11-24T10:00:00Z'},{id:2,role:'assistant',content:text,createdAt:'2026-11-24T10:00:01Z'}],before:null};
 else if(u.endsWith('/branding/ai/concepts'))d={analysis:'프로젝트 입력 정보를 확인했습니다.',items:['A','B'].map(code=>({code,title:`브랜드 콘셉트 ${code}`,keywords:'상품 · 가치 · 경험',message:'입력한 프로젝트 정보를 바탕으로 만든 콘셉트 설명입니다.',reason:'브랜드와 고객의 접점을 정리합니다.'}))};
 else if(u.endsWith('/branding/ai/names'))d={analysis:'브랜드 이름 후보입니다.',items:['이름 하나','이름 둘','이름 셋'].map(name=>({name,meaning:'브랜드가 전하는 의미',slogan:'입력한 슬로건',tone:'차분한 톤'}))};
 else if(u.endsWith('/target/ai'))d={analysis:'프로젝트 고객 가설입니다.',sourceHash:'visual-only',suggestions:[{targetCustomer:'입력한 고객',useCase:'일상에서 사용',differentiation:'상품의 특징',reason:'프로젝트 입력 정보에 기반한 제안'}]};
 else if(u.endsWith('/branding'))d={projectId:900001,conceptCode:'A',conceptName:'브랜드 콘셉트',brandName:'브랜드 이름',slogan:'사용자가 작성한 브랜드 문구',tone:'차분한 톤',status:'CONFIRMED'};
 else if(u.endsWith('/instagram/status'))d={connected:false,publishPermission:false,accounts:[]};
 else if(u.endsWith('/instagram/publications'))d=[];else if(u.endsWith('/youtube/status'))d={connected:false};
 else if(req.method!=='GET')d={saved:true};else{status=404;d={message:'시각 검증용 데이터 없음'};}
 res.statusCode=status;res.setHeader('Content-Type','application/json;charset=utf-8');res.end(JSON.stringify(d));
 });}}]});
