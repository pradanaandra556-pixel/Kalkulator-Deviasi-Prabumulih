// Sinkronisasi Master GAPEKA & Kalender Dinasan. Cloudflare D1 = sumber data, localStorage = cache.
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
let seen=snap(),queue=store.get('kai_queue',{}),busy=false,key=store.get('kai_key',''),init=store.get('kai_init',{m:false,c:false});
const part=t=>t==='master_gapeka'?'m':'c';

const bar=document.querySelector('header .bar');
bar.insertAdjacentHTML('afterbegin','<span id="sStat" role="status" style="font-size:12px;font-weight:700"></span><button class="btn l" id="sBtn">Masuk</button>');
document.body.insertAdjacentHTML('beforeend','<dialog id="sDlg" style="border:0;border-radius:12px;padding:18px"><form method="dialog" style="display:grid;gap:10px"><b>Masuk untuk mengedit</b><input id="sPass" type="password" placeholder="Kata sandi editor" required><button class="btn" value="ok">Masuk</button><button class="btn l" value="x" formnovalidate>Batal</button></form></dialog>');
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
  if(!key){apply(seen);later('Tekan Masuk dulu. Perubahan dibatalkan.');return}
  const now=snap(),all=[...new Set([...now.keys(),...seen.keys()])],p=k=>part(k.split('|')[0]);
  const touched=new Set(all.filter(k=>seen.get(k)!==now.get(k)).map(p));
  all.forEach(k=>{
    if(seen.get(k)===now.get(k)&&!(touched.has(p(k))&&!init[p(k)]))return;
    const base=queue[k]?queue[k].base:(init[p(k)]&&seen.has(k)?JSON.parse(seen.get(k)).row:null);
    queue[k]={...JSON.parse(now.get(k)||seen.get(k)),del:!now.has(k),base};
  });
  seen=now;cache();store.set('kai_queue',queue);flush();
}
saveMaster=()=>{save();fillTrains(curTrain()&&curTrain().trainNo)};
saveCal=save;

async function api(body){
  const r=await fetch('/api/sync',{method:body?'POST':'GET',cache:'no-store',headers:{'x-key':encodeURIComponent(key),'content-type':'application/json'},body:body&&JSON.stringify(body)});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d)throw Object.assign(new Error((d&&d.error)||'Server error '+r.status),{status:r.status});
  return d;
}
async function flush(){
  if(busy||!key||!Object.keys(queue).length)return;
  busy=true;status('Menyimpan…');
  const batch=Object.entries(queue).slice(0,20);
  try{
    await api({ops:batch.map(([,o])=>o)});
    batch.forEach(([k,o])=>{if(queue[k]===o)delete queue[k];else if(queue[k])queue[k].base=o.del?null:o.row;init[part(o.t)]=true});
    store.set('kai_init',init);store.set('kai_queue',queue);busy=false;
    if(Object.keys(queue).length)return flush();
    status('Tersimpan');pull();
  }catch(e){busy=false;
    if(e.status===409){
      store.set('kai_konflik_'+Date.now(),queue);queue={};store.set('kai_queue',queue);
      alert('Data sudah diubah dari perangkat lain. Sisa perubahan TIDAK disimpan (salinannya ada di perangkat). Data terbaru dimuat, silakan cek dan ulangi.');return pull();
    }
    status('Belum tersimpan');toast('Gagal menyimpan: '+e.message);
  }
}
async function pull(){
  if(busy)return;
  if(Object.keys(queue).length&&key)return flush();
  if(Object.keys(queue).length)return;
  try{
    const d=await api();
    if(busy||Object.keys(queue).length)return;
    const map=new Map();
    for(const t in PK)d.rows[t].forEach(row=>map.set(t+'|'+row[PK[t]],canon({t,row})));
    init=d.init;store.set('kai_init',init);
    // Bagian yang belum pernah diisi di server tidak menimpa data perangkat
    seen.forEach((v,k)=>{if(!init[part(k.split('|')[0])])map.set(k,v)});
    apply(map);status(init.m?'Tersimpan':'Database GAPEKA masih kosong');
  }catch(e){status('Server tidak terjangkau')}
}
const label=()=>{$('sBtn').textContent=key?'Keluar':'Masuk'};
$('sBtn').onclick=()=>{
  if(key){if(Object.keys(queue).length){toast('Masih ada perubahan yang belum tersimpan');return}key='';store.set('kai_key','');label()}
  else{$('sDlg').returnValue='';$('sDlg').showModal()}
};
$('sDlg').onclose=async()=>{
  if($('sDlg').returnValue!=='ok')return;
  key=$('sPass').value;$('sPass').value='';
  try{await api({ops:[]});store.set('kai_key',key);label();await pull();
    if(!init.m&&master.length&&confirm('Database masih kosong. Unggah '+master.length+' KA dari perangkat ini?')){[...seen.keys()].forEach(k=>{if(k.startsWith('master_gapeka|'))seen.delete(k)});save()}}
  catch(e){key='';toast('Gagal masuk: '+e.message)}
};
// Pulihkan backup situs lama: KA hanya ditambah, tidak ditimpa
$('mList').insertAdjacentHTML('beforebegin','<label class="btn l" style="margin-top:8px">Pulihkan backup lama<input id="oldBk" type="file" accept=".json" hidden></label>');
$('oldBk').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!key){alert('Tekan Masuk dulu.');return}
  try{
    await pull();
    const d=JSON.parse(await f.text()).data,get=(k,x)=>d[k]?JSON.parse(d[k]):x;
    const m=get('kai_master_gapeka',[]),low=t=>t.trainNo.toLowerCase();
    if(m.length&&!validMaster(m))throw new Error('Master GAPEKA tidak valid');
    if(new Set(m.map(low)).size!==m.length)throw new Error('Ada nomor KA ganda di file backup');
    const have=new Map(master.map(t=>[low(t),t])),add=m.filter(t=>!have.has(low(t)));
    const beda=m.filter(t=>have.has(low(t))&&canon(have.get(low(t)))!==canon(t)).map(t=>t.trainNo);
    if(!confirm('KA baru: '+add.length+'\nSudah ada tetapi berbeda (tidak ditimpa): '+(beda.join(', ')||'-')+'\nLanjutkan?'))return;
    const c=get('kai_dinasan',null);
    if(c&&confirm('Ganti kalender dinasan dengan isi backup?'))cal=c;
    const ids=new Set(recs.map(r=>r.id));
    recs=recs.concat(get('kai_history_records',[]).filter(r=>!ids.has(r.id))).sort((a,b)=>b.id-a.id);
    store.set('kai_history_records',recs);
    if(confirm('Pakai status jalur dan header laporan dari backup?'))['kai_tracks','kai_cfg'].forEach(k=>{if(d[k])store.set(k,JSON.parse(d[k]))});
    master=master.concat(add);save();
    alert('Backup dibaca. Tunggu status Tersimpan, lalu muat ulang halaman.');
    fillTrains();renderMaster();fillCalForm();renderCal();renderHist();
  }catch(x){alert('Gagal memulihkan: '+x.message)}
};
let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(pull,400)};
addEventListener('online',soon);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon()});
setInterval(()=>{if(!document.hidden)pull()},120000);
label();pull();
})();
