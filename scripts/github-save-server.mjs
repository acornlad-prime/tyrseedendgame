#!/usr/bin/env node
import http from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createGitBackup,BackupError} from './github-save-git.mjs';
import {backupPage,backupPageScript} from './github-save-page.mjs';

export const MAX_SAVE_BYTES=64*1024*1024;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json; charset=utf-8'};
export function createSaveServer({root,backup,nonce=randomBytes(32).toString('hex')}={}){
 root=path.resolve(root);
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"frame-ancestors 'none'");
  const origin=`http://127.0.0.1:${server.address().port}`;
  if(req.headers.host!==new URL(origin).host){json(res,403,{error:'This bridge only accepts its loopback address.'});return;}
  let pathname;try{pathname=new URL(req.url,origin).pathname;}catch{json(res,400,{error:'Invalid bridge address.'});return;}
  if(pathname.startsWith('/api/')){
   // No CORS allowance. The custom header blocks simple cross-site requests;
   // Origin/Fetch Metadata also block cross-site access and DNS rebinding.
   if(req.headers['x-long-hunger-request']!=='1'||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return json(res,403,{error:'Open the game on this bridge before saving.'});
   if(req.method==='POST'){
    const token=Buffer.from(String(req.headers['x-long-hunger-token']||'')),expected=Buffer.from(nonce);
    if(req.headers.origin!==origin||token.length!==expected.length||!timingSafeEqual(token,expected))return json(res,403,{error:'This save session has expired. Reopen the GitHub save dialog.'});
   }
   try{
    if(req.method==='GET'&&pathname==='/api/github-save')return json(res,200,{...await backup.status(),token:nonce});
    if(req.method==='POST'&&pathname==='/api/github-save/recheck')return json(res,200,{result:await backup.recheck()});
    const kind=pathname==='/api/github-save/current'?'current':pathname==='/api/github-save/original'?'original':null;
    if(req.method==='POST'&&kind){
     if(!/^text\/plain(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))return json(res,415,{error:'Send the complete memory as UTF-8 text.'});
     if(Number(req.headers['content-length'])>MAX_SAVE_BYTES)return json(res,413,{error:'This memory exceeds the 64 MiB save limit.'});
     const chunks=[];let bytes=0;
     for await(const chunk of req){bytes+=chunk.length;if(bytes>MAX_SAVE_BYTES){json(res,413,{error:'This memory exceeds the 64 MiB save limit.'});return;}chunks.push(chunk);}
     const raw=Buffer.concat(chunks);let text;
     try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);}catch{return json(res,400,{error:'This memory is not valid UTF-8 text.'});}
     if(!text.length)return json(res,400,{error:'This memory is empty.'});
     if(kind==='current'){
      try{const value=JSON.parse(text);if(!value||typeof value!=='object'||!Array.isArray(value.sites)||!Number.isFinite(value.elapsed))throw Error();}
      catch{return json(res,400,{error:'This is not a current Long Hunger memory. Use the original-memory option to preserve a damaged save unchanged.'});}
     }
     return json(res,200,await backup.save(text,kind));
    }
    return json(res,404,{error:'This bridge operation is unavailable.'});
   }catch(error){return json(res,error.code==='busy'?409:503,{error:error instanceof BackupError?error.message:'The bridge could not finish. Check its existing Git sign-in and network.',code:error.code||'bridge_failed',uncertain:!!error.uncertain,commit:error.commit||null});}
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  try{
   if(pathname==='/backup'){res.writeHead(200,{'Content-Type':types['.html']});res.end(req.method==='HEAD'?undefined:backupPage);return;}
   if(pathname==='/bridge/backup-page.js'){res.writeHead(200,{'Content-Type':types['.js']});res.end(req.method==='HEAD'?undefined:backupPageScript);return;}
   if(['/bridge/github-save.js','/bridge/github-save-ui.js','/bridge/github-save.css'].includes(pathname)){const name=pathname.split('/').at(-1),body=await readFile(new URL('../src/'+name,import.meta.url));res.writeHead(200,{'Content-Type':types[path.extname(name)]});res.end(req.method==='HEAD'?undefined:body);return;}
   const relative=decodeURIComponent(pathname==='/'?'/index.html':pathname).slice(1);
   if(!['index.html','favicon.svg','build-manifest.json'].includes(relative)&&!relative.startsWith('src/')&&!relative.startsWith('assets/'))throw Error();
   if(relative.split('/').some(part=>part.startsWith('.')||!part)||!types[path.extname(relative)])throw Error();
   const target=await realpath(path.resolve(root,relative)),base=await realpath(root);
   if(!target.startsWith(base+path.sep))throw Error();
   const body=await readFile(target);res.writeHead(200,{'Content-Type':types[path.extname(target)]});res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404);res.end('Not found');}
 });
 return server;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const args=process.argv.slice(2),option=name=>{const i=args.indexOf(name);return i<0?null:args[i+1];};
 const checkout=option('--backup-checkout');
 if(!checkout){console.error('Usage: node scripts/github-save-server.mjs --backup-checkout /absolute/path/to/separate-clean-checkout [--github-cli] [--dist] [--port 4174]');process.exitCode=1;}
 else{
  const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
  const backup=createGitBackup({checkout,useGitHubCli:args.includes('--github-cli')});
  try{
   await backup.status();
   const server=createSaveServer({root:args.includes('--dist')?path.join(project,'dist'):project,backup});
   server.requestTimeout=30_000;
   server.on('error',error=>{console.error(`The save bridge could not start (${error.code||'server error'}).`);process.exitCode=1;});
   server.listen(Number(option('--port')||4174),'127.0.0.1',()=>console.log(`Paste an existing memory at http://127.0.0.1:${server.address().port}/backup or open the local game at /. GitHub backups use the existing development branch. Keep this terminal open. No credentials are sent to the game.`));
  }catch(error){console.error(error instanceof BackupError?error.message:'The backup checkout is unavailable. Check its path and Git configuration.');process.exitCode=1;}
 }
}
