#!/usr/bin/env node
// BizWrap content studio renderer: headless Chrome (CLI screenshots, run in parallel) -> PNG stills and H.264 MP4 reels.
// (Chrome's DevTools screenshot hangs on this Mac in headless mode, so every frame is a short CLI render.)
// Usage:
//   node tools/render.mjs <src.html> <outDir> <prefix> [--slides N] [--story] [--reel] [--fps 30] [--frames 1,4.5] [--cover 1.6] [--jobs 6]
// Writes  <outDir>/<prefix>-1.png … -N.png (1080x1350 @2x), <prefix>-story.png (1080x1920 @2x),
//         <prefix>-reel.mp4 (1080x1920, 30 fps, H.264 High, yuv420p, no audio), <prefix>-reel-cover.png (1080x1920),
//         and review frames <prefix>-reel-tX.jpg for any --frames times (kept in a review/ subfolder).
import {spawn} from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';

const CHROME=process.env.CHROME_BIN||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].find(p=>fs.existsSync(p))||'chromium';
const FFMPEG=fs.existsSync('/opt/homebrew/bin/ffmpeg')?'/opt/homebrew/bin/ffmpeg':'ffmpeg';
const a=process.argv.slice(2);
const src=path.resolve(a[0]), outDir=path.resolve(a[1]), prefix=a[2];
const opt=(n,d)=>{const i=a.indexOf(n);return i<0?d:a[i+1]};
const nSlides=+opt('--slides',0), doStory=a.includes('--story'), doReel=a.includes('--reel'), fps=+opt('--fps',30), J=+opt('--jobs',6);
const reviewTimes=(opt('--frames','')||'').split(',').filter(Boolean).map(Number);
fs.mkdirSync(outDir,{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bwrender-'));
const profiles=[...Array(J)].map((_,i)=>{const p=path.join(tmp,'prof'+i);fs.mkdirSync(p);return p});

/* ms: optional time limit; a hung headless Chrome (seen 28 Dec 2026: one frame stuck 12 min) is killed and the shot retried */
function run(cmd,args,ms=0){return new Promise((res,rej)=>{let out='';const p=spawn(cmd,args,{stdio:['ignore','pipe','pipe']});const tm=ms?setTimeout(()=>{try{p.kill('SIGKILL')}catch(e){}},ms):null;p.stdout.on('data',d=>out+=d);p.stderr.on('data',()=>{});p.on('close',c=>{if(tm)clearTimeout(tm);c===0?res(out):rej(new Error(cmd+' exit '+c))})})}
const chromeArgs=(prof,w,h,dsf)=>['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--force-color-profile=srgb',`--user-data-dir=${prof}`,`--force-device-scale-factor=${dsf}`,'--virtual-time-budget=2500',`--window-size=${w},${h}`];
async function shot(prof,query,out,w,h,dsf){
  for(let tries=0;tries<3;tries++){
    try{await run(CHROME,[...chromeArgs(prof,w,h,dsf),`--screenshot=${out}`,'file://'+src+query],60000);if(fs.existsSync(out)&&fs.statSync(out).size>1000)return}catch(e){}
  }
  throw new Error('render failed: '+query);
}
async function pool(jobs){let i=0;await Promise.all(profiles.map(async prof=>{while(i<jobs.length){const j=jobs[i++];await j(prof)}}))}

const jobs=[];
for(let i=1;i<=nSlides;i++)jobs.push(p=>shot(p,`?k=slide&i=${i}`,path.join(outDir,`${prefix}-${i}.png`),1080,1350,2));
if(doStory)jobs.push(p=>shot(p,'?k=story',path.join(outDir,`${prefix}-story.png`),1080,1920,2));
await pool(jobs);
if(nSlides||doStory)console.log(`stills done: ${nSlides} slides${doStory?' + story':''}`);

if(doReel){
  const dom=await run(CHROME,[...chromeArgs(profiles[0],1080,1920,1),'--dump-dom','file://'+src+'?k=reel']);
  const dur=+(dom.match(/data-reel-dur="([\d.]+)"/)||[])[1];
  if(!dur)throw new Error('could not read reel duration');
  const N=Math.round(dur*fps), fdir=path.join(tmp,'frames');fs.mkdirSync(fdir);
  const t0=Date.now();let done=0;
  await pool([...Array(N)].map((_,f)=>async p=>{await shot(p,`?k=reel&t=${(f/fps).toFixed(4)}`,path.join(fdir,`${String(f).padStart(5,'0')}.png`),1080,1920,1);if(++done%60===0)process.stdout.write(`frames ${done}/${N}\n`)}));
  const out=path.join(outDir,`${prefix}-reel.mp4`);
  await run(FFMPEG,['-loglevel','error','-y','-framerate',String(fps),'-i',path.join(fdir,'%05d.png'),'-c:v','libx264','-preset','slow','-profile:v','high','-level','4.1','-crf','17','-pix_fmt','yuv420p','-r',String(fps),'-movflags','+faststart','-an',out]);
  const cover=+opt('--cover',1.6), rev=path.join(outDir,'review');fs.mkdirSync(rev,{recursive:true});
  fs.copyFileSync(path.join(fdir,`${String(Math.round(cover*fps)).padStart(5,'0')}.png`),path.join(outDir,`${prefix}-reel-cover.png`));
  for(const t of reviewTimes){const f=Math.min(N-1,Math.round(t*fps));await run(FFMPEG,['-loglevel','error','-y','-i',path.join(fdir,`${String(f).padStart(5,'0')}.png`),'-q:v','4',path.join(rev,`${prefix}-reel-t${t}.jpg`)])}
  console.log(`reel done: ${dur}s, ${N} frames in ${((Date.now()-t0)/1000).toFixed(0)}s -> ${out}`);
}
fs.rmSync(tmp,{recursive:true,force:true});
