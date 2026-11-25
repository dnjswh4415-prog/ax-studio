const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

/** Exercise compiled SPA and lazy chunks; never change tracked dist or contact a real backend. */
async function startBrowserFixture(root,fixture,port){
  const {build,preview}=await import('vite');
  const outDir=fs.mkdtempSync(path.join(os.tmpdir(),'ax-browser-'));
  let server;
  try{
    await build({root,configFile:false,logLevel:'warn',build:{outDir,emptyOutDir:true,
      rollupOptions:{input:{app:path.join(root,'index.html'),fixture}}}});
    server=await preview({root,configFile:false,logLevel:'warn',build:{outDir},preview:{host:'127.0.0.1',port,strictPort:true}});
    return async()=>{
      try{await new Promise((resolve,reject)=>server.httpServer.close(err=>err?reject(err):resolve()));}
      finally{fs.rmSync(outDir,{recursive:true,force:true});}
    };
  }catch(err){
    if(server)server.httpServer.close();
    fs.rmSync(outDir,{recursive:true,force:true});
    throw err;
  }
}
module.exports={startBrowserFixture};
