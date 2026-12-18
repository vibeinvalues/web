(function(){const m=document.querySelector('#splash .mk'),n=document.querySelector('#splash .nm');
if(m)document.getElementById('tlMk').src=m.src;if(n)document.getElementById('tlNm').src=n.src;})();

function endSplash(){const e=document.getElementById('splash');if(!e||e.dataset.x)return;e.dataset.x=1;e.classList.add('out');setTimeout(()=>e.remove(),750)}
(function(){const sp=document.getElementById('splash');if(!sp)return;
const imgs=[...sp.querySelectorAll('img')],nm=sp.querySelector('.nm');
let done=false;function fin(){if(done)return;done=true;setTimeout(endSplash,1200)}
Promise.all(imgs.map(i=>i.decode?i.decode().catch(()=>{}):Promise.resolve())).then(()=>{
 requestAnimationFrame(()=>{sp.classList.add('go');
  if(window.matchMedia('(prefers-reduced-motion:reduce)').matches)fin();
  else nm.addEventListener('animationend',fin,{once:true});});});
setTimeout(fin,9000);})();

const LANGI={auto:'Reply in the same language as the question (English, Malayalam, Arabic; Manglish → Malayalam script).',ar:'Write the whole answer in Arabic (العربية) regardless of the question language.',ml:'Write the whole answer in Malayalam script (മലയാളം) regardless of the question language.',en:'Write the whole answer in English regardless of the question language.'};
const NAMES={en:'English',ml:'Malayalam (Malayalam script)',ar:'Arabic'};
const LB={en:'ENGLISH',ml:'മലയാളം',ar:'العربية'};
function cuse(n){try{if(window.claude&&typeof window.claude.use==='function')return Promise.resolve(window.claude.use(n)).catch(()=>null)}catch(e){}return Promise.resolve(null)}
let posts=[],db=null,sample=null,isAdmin=false,unlocked=false,doubts=[];
const $=id=>document.getElementById(id);
function tri(parent,title,body){
 for(const k of ['en','ml','ar']){
  if(!(title&&title[k])&&!(body&&body[k]))continue;
  const d=document.createElement('div');d.className='blk';d.dir=k==='ar'?'rtl':'ltr';
  const l=document.createElement('div');l.className='lb';l.textContent=LB[k];
  const h=document.createElement('h2');h.textContent=title[k]||'';
  const p=document.createElement('p');p.textContent=body[k]||'';
  d.append(l,h,p);parent.appendChild(d)}}
function render(){const box=$('posts');box.textContent='';
 if(!posts.length){const p=document.createElement('p');p.className='small';p.textContent='No posts yet.';box.appendChild(p);return}
 for(const p of posts){const c=document.createElement('div');c.className='card';
  if(unlocked){const d=document.createElement('button');d.className='del';d.textContent='Delete';
   d.onclick=async()=>{try{await db.doc('posts/'+p.id).delete()}catch(e){}};c.appendChild(d)}
  const dt=document.createElement('div');dt.className='date';dt.textContent=new Date(p.ts).toLocaleDateString('en-GB',{dateStyle:'long'});
  c.appendChild(dt);tri(c,p.title,p.body);
  for(const id of []){if(!/^[0-9a-f]{32}$/.test(id))continue;const im=document.createElement('img');im.className='pimg';im.loading='lazy';im.src='/_blob/'+id;c.appendChild(im)}
  box.appendChild(c)}}
function parse(t,needBody){
 const out={title:{},body:{}};
 const re=/===(EN|ML|AR)===/g;const idx=[];let m;
 while((m=re.exec(t)))idx.push({k:m[1].toLowerCase(),s:m.index,e:re.lastIndex});
 idx.forEach((x,i)=>{const chunk=t.slice(x.e,i+1<idx.length?idx[i+1].s:t.length).trim();
  const nl=chunk.indexOf('\n');
  out.title[x.k]=(nl<0?chunk:chunk.slice(0,nl)).replace(/^\s*TITLE:\s*/i,'').trim();
  out.body[x.k]=nl<0?'':chunk.slice(nl+1).trim()});
 for(const k of ['en','ml','ar'])if(!out.title[k]||(needBody&&!out.body[k]))throw {code:'bad_format',message:'Missing '+k};
 return out}
let myId=null,markSet=false;
async function getId(){if(myId)return myId;try{const u=await cuse('user');myId=u?await u.id():null}catch(e){}return myId}
function saveDoubt(id,o){(async()=>{try{const uid=await getId();if(!uid||!db)return;if(!markSet){markSet=true;await db.doc('doubts/'+uid).set({ts:Date.now()})}await db.doc('doubts/'+uid+'/items/'+id).set(o)}catch(e){}})()}
const dSubs={},dBy={};
function watchDoubts(){db.collection('doubts').onSnapshot(s=>{s.docs.forEach(d=>{const u=d.id;if(dSubs[u])return;dSubs[u]=1;db.collection('doubts/'+u+'/items').onSnapshot(ss=>{dBy[u]=ss.docs.map(x=>Object.assign({id:x.id,uid:u},x.data()));doubts=[].concat(...Object.values(dBy)).sort((a,b)=>b.ts-a.ts);updHist()},()=>{})})},()=>{})}
function updHist(){$('histBtn').textContent='📜 History · ഹിസ്റ്ററി ('+doubts.length+')';if(!$('hist').hidden)renderHist()}
function renderHist(){const h=$('hist');h.textContent='';
 if(!doubts.length){h.textContent='ഇതുവരെ ഡൗട്ട്സ് ഒന്നും ഇല്ല · No doubts yet.';return}
 doubts.forEach(d=>{const w=document.createElement('div');w.className='card';w.style.margin='8px 0';
  const t=document.createElement('div');t.className='small';t.textContent=new Date(d.ts).toLocaleString();
  const q=document.createElement('div');q.style.cssText='font-weight:600;margin:4px 0;white-space:pre-wrap';q.textContent=d.q||'';
  w.append(t,q);
  if(d.a){const x=document.createElement('details');const s=document.createElement('summary');s.textContent='AI answer';const p=document.createElement('div');p.style.cssText='white-space:pre-wrap;margin-top:6px';p.textContent=d.a;x.append(s,p);w.appendChild(x)}
  const del=document.createElement('button');del.className='del';del.textContent='Delete';del.onclick=async()=>{try{await db.doc('doubts/'+d.uid+'/items/'+d.id).delete()}catch(e){}};w.appendChild(del);h.appendChild(w)})}
$('histBtn').onclick=()=>{const h=$('hist');h.hidden=!h.hidden;renderHist()};
async function init(){
 try{const u=await cuse('user');isAdmin=u?await u.canEdit():false}catch(e){}
 $('adminBtn').hidden=false;$('adminBtn').onclick=()=>{const box=$(unlocked?'admin':'lock');box.hidden=!box.hidden};
 const open=()=>{if($('pw').value!=='1066'){$('pwSt').textContent='Wrong password';return}
  unlocked=true;if(db&&!window._wd){window._wd=1;watchDoubts()}$('pw').value='';$('pwSt').textContent='';$('lock').hidden=true;$('admin').hidden=false;try{sessionStorage.setItem('vivAdmin','1')}catch(e){}render()};
 $('pwBtn').onclick=open;$('pw').onkeydown=e=>{if(e.key==='Enter')open()};
 {let ok=false;try{ok=sessionStorage.getItem('vivAdmin')==='1'}catch(e){}if(ok){unlocked=true;$('admin').hidden=false}}
 try{db=await cuse('db')}catch(e){}
 try{sample=await cuse('sample')}catch(e){}

 if(db){db.collection('posts').onSnapshot(s=>{posts=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>b.ts-a.ts);render()},()=>{})}
 if(db&&unlocked)watchDoubts();
 if(db){db.collection('photos').onSnapshot(s=>{photos=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>b.ts-a.ts);renderPhotos()},()=>{})}
 render()}
$('addBtn').onclick=async()=>{
 const title=$('pt').value.trim(),body=$('pb').value.trim(),idea=$('pi').value.trim();
 const st=$('addSt'),prev=$('prev');
 if(!title){st.textContent='Please write the title.';return}
 if(!sample){st.textContent='AI is not available here.';return}
 if(!db){st.textContent='Saving is not available here.';return}
 $('addBtn').disabled=true;st.textContent='Translating…';prev.hidden=false;prev.textContent='';
 try{
  const r=await sample('The post below may be in ANY language (English, Malayalam, Arabic, Manglish = Malayalam typed in English letters, Hindi, or mixed). Detect the language yourself. Give the post in English, Malayalam (proper Malayalam script) and Arabic. For the language it was written in, keep the wording and only fix typos. '+(idea?(body?'The author also gave the IDEA/CONCEPT of the post. Keep the post body wording as written (only fix typos), but make sure it follows this idea. ':'The post body is empty, but the author gave the TITLE and the IDEA/CONCEPT. Write a complete, warm, well-structured post (3 to 5 short paragraphs) that expresses this idea under this title, in each of the three languages. '):'If the post body is empty, output only the title under each marker. ')+'Output EXACTLY this format and nothing else (title on one line, then the body):\n===EN===\n<title>\n<body>\n===ML===\n<title>\n<body>\n===AR===\n<title>\n<body>\n\nPOST TITLE: '+title+'\n'+(idea?'POST IDEA/CONCEPT:\n'+idea+'\n':'')+'POST BODY:\n'+body,{cache:false,onText:x=>{prev.textContent=x.text}});
  const data=parse(r.text,!!(body||idea));
  st.textContent='Saving…';
  const imgs=[];const files=[...$('pf').files];
  if(files.length){
   if(!assets)throw {code:'no_photos',message:'Photo upload is not available here'};
   for(let i=0;i<files.length;i++){st.textContent='Uploading photo '+(i+1)+'/'+files.length+'…';let b;try{b=await shrink(files[i])}catch(e){b=files[i]}const r=await assets.upload(b);imgs.push(r.id);await db.doc('photos/ph'+Date.now()+'_'+i).set({ts:Date.now()+i,img:r.id})}
  }
  await db.doc('posts/p'+Date.now()).set({ts:Date.now(),title:data.title,body:data.body,imgs:imgs});
  $('pf').value='';$('thumbs').textContent='';
  prev.textContent='';prev.hidden=true;
  prev.className='raw';
  $('pt').value='';$('pb').value='';$('pi').value='';st.textContent='';window.scrollTo({top:0,behavior:'smooth'})
 }catch(e){console.error(e);st.textContent='Error: '+((e&&e.code)||'unknown')+' '+((e&&e.message)?String(e.message).slice(0,140):'')}
 $('addBtn').disabled=false};
let hadith=false;
$('hadBtn').onclick=()=>{hadith=!hadith;$('hadBtn').setAttribute('aria-pressed',hadith)};
async function sampleFull(prompt,onText){
 let acc='';
 for(let round=0;round<8;round++){
  const input=round===0?prompt:[{role:'user',content:prompt},{role:'assistant',content:acc.trimEnd()},{role:'user',content:'Continue exactly from where you stopped. Do not repeat anything and do not add any introduction.'}];
  let r;
  for(let a=0;;a++){
   try{r=await sample(input,{cache:false,onText:x=>onText(acc+x.text)});break}
   catch(e){if(e&&e.code==='rate_limited'&&a<3){onText(acc+'\n\n⏳ …');await new Promise(z=>setTimeout(z,6000*(a+1)));continue}throw e}
  }
  acc+=r.text;onText(acc);
  if(!r.truncated)return {text:acc,truncated:false};
 }
 return {text:acc,truncated:true};
}
let lastAns='',ansCache={},ansTok=0;
$('lang').onchange=async()=>{
 const v=$('lang').value,a=$('ans');
 if(!lastAns||$('askBtn').disabled)return;
 if(ansCache[v]){a.hidden=false;a.textContent=ansCache[v];return}
 if(!sample){try{sample=await cuse('sample')}catch(e){}}
 if(!sample)return;
 const tok=++ansTok;
 $('askBtn').disabled=true;a.textContent='…';
 try{
  const r=await sampleFull('Translate the answer below into '+NAMES[v]+'. Keep the meaning, the paragraphs and the tone exactly. Write plain text only, with no Markdown symbols such as ** or #. Keep any Arabic hadith text in Arabic as it is, and translate only its explanation and labels. Output only the translation.\n\nANSWER:\n'+lastAns,x=>{if(tok===ansTok)a.textContent=x});
  ansCache[v]=r.text;if(tok===ansTok)a.textContent=r.text;
 }catch(e){if(tok===ansTok)a.textContent='ഭാഷ മാറ്റാൻ കഴിഞ്ഞില്ല. ഒന്നുകൂടി ശ്രമിക്കുക.'}
 $('askBtn').disabled=false};
$('askBtn').onclick=async()=>{
 const q=$('q').value.trim();
 const a=$('ans');if(!q){a.hidden=false;a.textContent='ആദ്യം ഒരു ചോദ്യം എഴുതുക.';return}
 a.hidden=false;a.textContent='…';
 if(!sample){try{sample=await cuse('sample')}catch(e){}}
 if(!sample){a.textContent='AI ഇവിടെ ലഭ്യമല്ല. ഈ പേജ് claude.ai ലിങ്കിൽ തുറന്ന്, ചോദിക്കുമ്പോൾ Allow നൽകുക.';return}
 $('askBtn').disabled=true;
 const dd={ts:Date.now(),q:q,lang:$('lang').value},did='d'+Date.now()+'_'+Math.random().toString(36).slice(2,6);saveDoubt(did,dd);
 const ctx=posts.slice(0,200).map(p=>'- '+((p.title&&p.title.en)||'')+': '+((p.body&&p.body.en)||'').slice(0,8000)).join('\n');
 try{
  const r=await sampleFull('You are the helpful assistant of the website "Vibe in Values". Answer the visitor’s question kindly, clearly and in detail: start with a direct answer, then explain it fully with reasons, examples and practical points, in several short paragraphs. Write plain text only, with no Markdown symbols such as ** or #. Answer ANY question the visitor asks, on any topic, whether or not it is related to this website. Use the site’s posts below when they are relevant; otherwise answer from your general knowledge without saying that the posts do not cover it. The only exception: if the question asks for obscene, sexually explicit or vulgar content (ashleelam), politely decline in one short sentence in the answer language and do not provide that content; answer everything else fully. '+LANGI[$('lang').value]+(hadith?' HADITH MODE: after the answer, add a section titled "Hadith" (in the answer language: Hadith / ഹദീസ് / حديث) giving the authentic hadith(s) most relevant to the question: the Arabic text, a translation in the answer language, and the source (collection name, book/number, and grading if known). Only cite hadith you are confident are authentic and correctly attributed; never invent one; if none clearly applies, say so and suggest asking a scholar.':'')+'\n\nSITE POSTS:\n'+(ctx||'(none yet)')+'\n\nQUESTION: '+q,x=>{a.textContent=x});
  lastAns=r.text;saveDoubt(did,Object.assign({},dd,{a:r.text.slice(0,6000)}));ansCache={auto:r.text};ansCache[$('lang').value]=r.text;a.textContent=r.text
 }catch(e){a.textContent=(e&&e.code==='not_granted')?'AI ഉപയോഗിക്കാൻ അനുമതി (Allow) നൽകിയിട്ടില്ല. ഒരിക്കൽ കൂടി Ask AI അമർത്തി Allow കൊടുക്കുക.':(e&&e.code==='rate_limited')?'കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.':'Error: '+((e&&e.code)||'unknown')+' '+((e&&e.message)?String(e.message).slice(0,140):'')}
 $('askBtn').disabled=false};
function tab(w){$('viewP').hidden=w!=='P';$('viewQ').hidden=w!=='Q';$('tabP').classList.toggle('on',w==='P');$('tabQ').classList.toggle('on',w==='Q')}
$('tabP').onclick=()=>tab('P');$('tabQ').onclick=()=>tab('Q');
let assets=null;let photos=[];
function renderPhotos(){const g=$('grid');g.textContent='';
 const list=photos.filter(p=>/^[0-9a-f]{32}$/.test(p.img||''));$('gal').hidden=!list.length;
 for(const p of list){const w=document.createElement('div');w.className='ph';
  const im=document.createElement('img');im.loading='lazy';im.alt='';im.src='/_blob/'+p.img;
  im.onclick=()=>{$('lbi').src=im.src;$('lb').hidden=false};w.appendChild(im);
  if(unlocked){const d=document.createElement('button');d.className='del';d.textContent='✕';
   d.onclick=async()=>{try{await db.doc('photos/'+p.id).delete()}catch(e){}};w.appendChild(d)}
  g.appendChild(w)}}
const _render=render;render=function(){_render();renderPhotos()};
$('lb').onclick=()=>{$('lb').hidden=true};
$('photoBtn').onclick=async()=>{const st=$('addSt'),files=[...$('pf').files];
 if(!files.length){st.textContent='ഫോട്ടോ തിരഞ്ഞെടുക്കുക.';return}
 if(!db){st.textContent='Saving is not available here.';return}
 $('photoBtn').disabled=true;
 try{
  if(!assets){try{assets=await cuse('assets')}catch(e){}}
  if(!assets)throw {code:'no_photos',message:'Photo upload is not available here'};
  for(let i=0;i<files.length;i++){st.textContent='Uploading '+(i+1)+'/'+files.length+'…';
   let b;try{b=await shrink(files[i])}catch(e){b=files[i]}
   const r=await assets.upload(b);
   await db.doc('photos/ph'+Date.now()+'_'+i).set({ts:Date.now()+i,img:r.id})}
  $('pf').value='';$('thumbs').textContent='';st.textContent='';tab('P');
  setTimeout(()=>{const g=$('gal');if(!g.hidden)g.scrollIntoView({behavior:'smooth'})},400)
 }catch(e){console.error(e);st.textContent='Error: '+((e&&e.code)||'unknown')+' '+((e&&e.message)?String(e.message).slice(0,140):'')}
 $('photoBtn').disabled=false};
cuse('assets').then(a=>{assets=a}).catch(()=>{});
function readData(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('Cannot read photo'));r.readAsDataURL(f)})}
async function shrink(f){const src=await readData(f);
 return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1600/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?res(b):rej(new Error('Photo error')),'image/jpeg',0.85)};im.onerror=()=>rej(new Error('Bad photo'));im.src=src})}
$('pf').onchange=async()=>{const t=$('thumbs');t.textContent='';for(const f of [...$('pf').files]){try{const im=document.createElement('img');im.src=await readData(f);t.appendChild(im)}catch(e){}}};
$('adminBtn').addEventListener('click',()=>tab('P'));
init();
