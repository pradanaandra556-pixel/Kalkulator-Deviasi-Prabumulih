// Sinkronisasi Master GAPEKA & Kalender Dinasan. Supabase = sumber data, localStorage = cache.
(()=>{
const PK={master_gapeka:'train_no',kalender_config:'id',kalender_override:'key'};
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const pos=store.get('kai_pos',{});
const snap=()=>{const m=new Map(),add=(t,row)=>m.set(t+'|'+row[PK[t]],{t,row});
  master.forEach((x,i)=>add('master_gapeka',{train_no:x.trainNo,train_name:x.trainName,schedules:x.schedules,pos:pos[x.trainNo]??=i-Date.now()}));
  add('kalender_config',{id:1,anchor:cal.anchor,hours:cal.hours,groups:cal.groups});
  Object.entries(cal.ov).forEach(([key,code])=>add('kalender_override',{key,code}));
  return new Map([...m].map(([k,v])=>[k,canon(v)]))};
if(!store.get('kai_backup_sebelum_sync',null))store.set('kai_backup_sebelum_sync',{master,cal});
let seen=snap(),queue=store.get('kai_queue',{}),busy=false,canEdit=store.get('kai_editor',false),db=null;

const bar=document.querySelector('header .bar');
bar.insertAdjacentHTML('afterbegin','<span id="sStat" role="status" style="font-size:12px;font-weight:700"></span><button class="btn l" id="sBtn">Masuk</button>');
document.body.insertAdjacentHTML('beforeend','<dialog id="sDlg" style="border:0;border-radius:12px;padding:18px"><form method="dialog" style="display:grid;gap:10px"><b>Masuk untuk mengedit</b><input id="sMail" type="email" placeholder="Email" required><input id="sPass" type="password" placeholder="Kata sandi" required><button class="btn" value="ok">Masuk</button><button class="btn l" value="x" formnovalidate>Batal</button></form></dialog>');
const status=s=>{$('sStat').textContent=s};
const later=m=>setTimeout(()=>toast(m),0);

function apply(map){
  const before=canon([...snap()].sort()),rows={master_gapeka:[],kalender_config:[],kalender_override:[]};
  map.forEach(s=>{const{t,row}=JSON.parse(s);rows[t].push(row)});
  const keep=curTrain()&&curTrain().trainNo;
  master=rows.master_gapeka.sort((a,b)=>a.pos-b.pos).map(r=>{pos[r.train_no]=r.pos;return{trainNo:r.train_no,trainName:r.train_name,schedules:r.schedules}});
  const c=rows.kalender_config[0];
  if(c)cal={anchor:c.anchor,hours:c.hours,groups:c.groups,ov:{}};
  cal.ov=Object.fromEntries(rows.kalender_override.map(r=>[r.key,r.code]));
  cache();seen=snap();
  if(canon([...seen].sort())===before)return;
  fillTrains(keep);renderMaster();fillCalForm();renderCal();
}
function cache(){store.set('kai_master_gapeka',master);store.set('kai_dinasan',cal);store.set('kai_pos',pos)}

function save(){
  if(!db||!canEdit){apply(seen);later(db?'Masuk sebagai editor dulu. Perubahan dibatalkan.':'Database belum diatur. Perubahan dibatalkan.');return}
  const now=snap();
  now.forEach((v,k)=>{if(seen.get(k)!==v)queue[k]={...JSON.parse(v),del:false}});
  seen.forEach((v,k)=>{if(!now.has(k))queue[k]={...JSON.parse(v),del:true}});
  seen=now;cache();store.set('kai_queue',queue);flush();
}
saveMaster=()=>{save();fillTrains(curTrain()&&curTrain().trainNo)};
saveCal=save;

const ok=r=>{if(r.error)throw r.error;return r.data};
async function flush(){
  if(busy||!db||!Object.keys(queue).length)return;
  busy=true;status('Menyimpan…');
  try{
    if(!ok(await db.rpc('is_editor')))throw new Error('Akun ini bukan editor atau sesi habis');
    const batch=Object.entries(queue);
    for(const t in PK){
      const up=batch.filter(([,o])=>o.t===t&&!o.del).map(([,o])=>o.row),rm=batch.filter(([,o])=>o.t===t&&o.del).map(([,o])=>o.row[PK[t]]);
      if(up.length)ok(await db.from(t).upsert(up));
      for(let i=0;i<rm.length;i+=100)ok(await db.from(t).delete().in(PK[t],rm.slice(i,i+100)));
    }
    batch.forEach(([k,o])=>{if(queue[k]===o)delete queue[k]});
    store.set('kai_queue',queue);busy=false;
    if(Object.keys(queue).length)return flush();
    status('Tersimpan');pull();
  }catch(e){busy=false;status('Gagal menyimpan');toast('Gagal menyimpan: '+e.message)}
}

async function all(t){
  let out=[];
  for(let i=0;;i+=1000){const d=ok(await db.from(t).select('*').order(PK[t]).range(i,i+999));out=out.concat(d);if(d.length<1000)return out}
}
async function pull(){
  if(!db||busy||Object.keys(queue).length)return flush();
  try{
    const map=new Map();
    for(const t in PK)(await all(t)).forEach(row=>map.set(t+'|'+row[PK[t]],canon({t,row})));
    if(busy||Object.keys(queue).length)return;
    // Database masih tanpa kalender: jangan timpa kalender perangkat ini
    const empty=!map.has('kalender_config|1');
    if(empty)seen.forEach((v,k)=>{if(k.startsWith('kalender_'))map.set(k,v)});
    apply(map);status('Tersimpan');
    if(empty){status('Kalender belum diunggah');
      if(canEdit&&!pull.asked){pull.asked=true;if(confirm('Database belum punya kalender. Unggah kalender di perangkat ini sebagai data awal?')){[...seen.keys()].filter(k=>k.startsWith('kalender_')).forEach(k=>seen.delete(k));save()}}}
  }catch(e){status('Gagal memuat data')}
}

const C=window.SUPA||{};
if(!C.url||!C.key||!window.supabase){status('Database belum diatur');return}
db=window.supabase.createClient(C.url,C.key);
async function auth(){
  const{data}=await db.auth.getSession();
  if(!data.session)canEdit=false;
  else{const r=await db.rpc('is_editor');if(!r.error)canEdit=!!r.data}
  store.set('kai_editor',canEdit);
  $('sBtn').textContent=data.session?'Keluar':'Masuk';
  await pull();
}
$('sBtn').onclick=async()=>{
  if($('sBtn').textContent==='Keluar'){if(Object.keys(queue).length){toast('Masih ada perubahan yang belum tersimpan');return}await db.auth.signOut();auth()}
  else{$('sDlg').returnValue='';$('sDlg').showModal()}
};
$('sDlg').onclose=async()=>{
  if($('sDlg').returnValue!=='ok')return;
  const{error}=await db.auth.signInWithPassword({email:$('sMail').value,password:$('sPass').value});
  $('sPass').value='';
  if(error)toast('Gagal masuk: '+error.message);else auth();
};
let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(pull,400)};
const ch=db.channel('kai');
Object.keys(PK).forEach(table=>ch.on('postgres_changes',{event:'*',schema:'public',table},soon));
ch.subscribe();
addEventListener('online',soon);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon()});
setInterval(pull,30000);
auth();
})();
