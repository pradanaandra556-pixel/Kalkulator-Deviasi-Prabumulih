const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const LBL={ls:'Langsung (ls)',dat:'Kedatangan (dat)',ber:'Keberangkatan (ber)'};
const RANK={dat:0,ls:1,ber:2};
const DAYS=['MINGGU','SENIN','SELASA','RABU','KAMIS','JUM’AT','SABTU'];
const MON=['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'];

// Data default (Stasiun Prabumulih). Format: [no, nama, [[gerak, jam], ...]]
// CATATAN: contoh data — cocokkan dengan GAPEKA resmi sebelum dipakai.
const DEFTRACKS=()=>["I","II","III","IV","V"].map(r=>({name:"Jalur "+r,status:"Kosong"}));

let master=store.get('kai_master_gapeka',null);
// kai_gapeka_ver = versi data permanen (server / gapeka.js) yang menjadi dasar data di perangkat ini.
// kai_master_dirty = ada perubahan di perangkat ini yang belum disimpan ke server.
let gVer=store.get('kai_gapeka_ver',0);
let mDirty=store.get('kai_master_dirty',null);
// Perangkat lama (sebelum ada penyimpanan server): anggap datanya belum tersimpan agar tidak tertimpa.
if(mDirty===null){mDirty=Array.isArray(master)&&master.length>0;store.set('kai_master_dirty',mDirty)}
// gapeka.js = jadwal permanen cadangan; dipakai bila perangkat belum punya data atau file-nya versi lebih baru
const PERM=window.GAPEKA;
if(PERM&&Array.isArray(PERM.data)&&(!Array.isArray(master)||(!mDirty&&PERM.ver>gVer))){master=PERM.data;gVer=PERM.ver;store.set('kai_master_gapeka',master);store.set('kai_gapeka_ver',gVer)}
if(!Array.isArray(master))master=[];
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
let recs=store.get('kai_history_records',[]);
let tracks=(()=>{const sv=store.get('kai_tracks',null);return DEFTRACKS().map((t,i)=>{const o=Array.isArray(sv)?sv.find(x=>x&&x.name===t.name)||sv[i]:null;return {name:t.name,status:(o&&String(o.status||'').trim())||'Kosong'}})})();
let cfg=store.get('kai_cfg',{station:'Stasiun Besar C Prabumulih',shift:'00.00 s/d 11.59'});

const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const sig=()=>{/*simpan*/};
function toast(m){const t=$('toast');t.textContent=m;t.classList.remove('hidden');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.add('hidden'),3000)}
function updateFooter(){
  const rep=!$('pRep').classList.contains('hidden'),d=(rep?$('rDate').value:$('hDateIn').value)||today(),g={};
  dayRecs(d).forEach(r=>{const k=r.trainNo+'|'+r.trainDate;g[k]=g[k]===undefined?r.deviation:Math.max(g[k],r.deviation)});
  const v=Object.values(g);
  $('fL').textContent=v.length;$('fO').textContent=v.filter(x=>x<=2).length;$('fT').textContent=v.filter(x=>x>2).length;$('fD').textContent='Tgl lewat '+d;
}
function tick(){
  const n=new Date();
  $('clk').textContent=n.toLocaleTimeString('id-ID',{hour12:false,timeZoneName:'short'}).replace(/\./g,':');
  $('cdt').textContent=n.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
}
function tab(t){
  const m={calc:['pCalc','tbCalc'],rep:['pRep','tbRep'],rekap:['pRekap','tbRekap'],cal:['pCal','tbCal']};
  for(const k in m){const on=k===t;$(m[k][0]).classList.toggle('hidden',!on);$(m[k][1]).classList.toggle('on',on)}
  calEdit=false;buildReport();if(t==='rekap')buildRekap();if(t==='cal')renderCal();
}

// ---- Kalkulator
function fillTrains(keep){
  const s=$('selTrain'),prev=keep||s.value;
  s.innerHTML=master.map(t=>`<option value="${esc(t.trainNo)}">${esc(t.trainNo)} - ${esc(t.trainName)}</option>`).join('');
  if(!master.length){s.innerHTML='<option value="">(Master kosong)</option>'}
  else if(master.some(t=>t.trainNo===prev))s.value=prev;
  $('bMaster').textContent=master.length;syncTrainInput();fillSched();
}
const curTrain=()=>master.find(t=>t.trainNo===$('selTrain').value);
// ---- Cari KA dengan mengetik
let ddList=[],ddIdx=0;
function trainLabel(t){return t?t.trainNo+' - '+t.trainName:''}
function syncTrainInput(){const q=$('trainQ');q.value=trainLabel(curTrain());q.placeholder=master.length?'Ketik no / nama KA…':'(Master GAPEKA kosong)'}
function trainMatches(){
  const q=$('trainQ').value.trim().toLowerCase(),cur=trainLabel(curTrain()).toLowerCase();
  const all=!q||q===cur;
  return master.map((t,i)=>i).filter(i=>all||(master[i].trainNo+' '+master[i].trainName).toLowerCase().includes(q)).slice(0,40);
}
function trainSearch(){
  ddList=trainMatches();ddIdx=0;renderDD();
}
function renderDD(){
  const d=$('trainDD');
  if(!master.length){d.classList.add('hidden');return}
  d.innerHTML=ddList.length?ddList.map((i,k)=>`<div class="ddi${k===ddIdx?' on':''}" onmousedown="pickTrain(${i});event.preventDefault()"><b>${esc(master[i].trainNo)}</b> <span class="sub">${esc(master[i].trainName)}</span></div>`).join(''):'<div class="ddi" style="color:var(--mut);cursor:default">KA tidak ditemukan</div>';
  d.classList.remove('hidden');
  const on=d.querySelector('.ddi.on');if(on)on.scrollIntoView({block:'nearest'});
}
function pickTrain(i){
  const t=master[i];if(!t)return;
  const changed=$('selTrain').value!==t.trainNo;
  $('selTrain').value=t.trainNo;$('trainDD').classList.add('hidden');syncTrainInput();
  if(changed)fillSched();
  $('trainQ').blur();
}
function trainKey(e){
  if(e.key==='Enter'){e.preventDefault();if(ddList.length&&!$('trainDD').classList.contains('hidden'))pickTrain(ddList[ddIdx]);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();if($('trainDD').classList.contains('hidden'))trainSearch();
    if(ddList.length){ddIdx=(ddIdx+(e.key==='ArrowDown'?1:-1)+ddList.length)%ddList.length;renderDD()}return;
  }
  if(e.key==='Escape'){$('trainDD').classList.add('hidden');syncTrainInput()}
}
function trainBlur(){
  const q=$('trainQ').value.trim().toLowerCase();$('trainDD').classList.add('hidden');
  if(q&&q!==trainLabel(curTrain()).toLowerCase()){
    const ex=master.findIndex(t=>t.trainNo.toLowerCase()===q),m=trainMatches();
    if(ex>=0){pickTrain(ex);return}
    if(m.length===1){pickTrain(m[0]);return}
  }
  syncTrainInput();
}
function fillSched(){
  const t=curTrain(),s=$('selSched');
  s.innerHTML=t?[...new Set(t.schedules.map(x=>x.station))].map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join(''):'';
  showSched();
}
function showSched(keep){
  pm={};
  if(keep!==true)blb=false;
  const bm=baseMoves(),canBlb=bm.some(x=>x.type==='ls')&&!bm.some(x=>x.type!=='ls');
  $('blbBox').classList.toggle('hidden',!canBlb);
  $('blbChk').checked=canBlb&&blb;
  $('mv').innerHTML=curMoves().map((c,i)=>`<div class="mvr"><div class="bar" style="justify-content:space-between;margin-bottom:8px"><b>${LBL[c.type]||c.type}${c.blb?' · BLB':''}</b><span class="sub">${c.blb?'Acuan GAPEKA (ls)':'GAPEKA'} <b class="mono">${esc(c.time)}</b></span></div><div class="row"><div><label>Jam Aktual</label><input type="time" id="a_${i}" oninput="refresh()"></div><div><label>Tanggal Lewat</label><input type="date" id="p_${i}" oninput="pm[${i}]=true;refresh()"></div></div><p class="sub mono" id="v_${i}" style="margin:8px 0 0"></p></div>`).join('');
  refresh();
}
const toMin=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
const dayNum=s=>{const[y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)};
const addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10)};
function dev(kd,sch,pd,act){return (dayNum(pd)-dayNum(kd))*1440+toMin(act)-toMin(sch)}
let pm={},blb=false;
function baseMoves(){const t=curTrain();return t?t.schedules.filter(x=>x.station===$('selSched').value).sort((a,b)=>RANK[a.type]-RANK[b.type]):[]}
// Berhenti Luar Biasa: KA yang di GAPEKA langsung (ls) tetapi berhenti -> input dat & ber, acuan jam ls
function curMoves(){
  const b=baseMoves(),ls=b.find(x=>x.type==='ls');
  if(blb&&ls&&!b.some(x=>x.type!=='ls'))return ['dat','ber'].map(type=>({station:ls.station,type,time:ls.time,blb:true}));
  return b;
}
function toggleBlb(){blb=$('blbChk').checked;showSched(true)}
function refresh(){
  const kd=$('tDate').value||today();
  curMoves().forEach((c,i)=>{
    const act=$('a_'+i).value;
    if(!pm[i]){let off=0;if(act){const x=toMin(act)-toMin(c.time);off=x<-720?1:x>720?-1:0}$('p_'+i).value=addDays(kd,off)}
    const pd=$('p_'+i).value||kd;
    $('v_'+i).textContent=act?`Deviasi ${fmt(dev(kd,c.time,pd,act))} mnt (GAPEKA ${kd} ${c.time} → aktual ${pd} ${act})`:'';
  });
}
const fmt=d=>d>=0?'+'+d:String(d);
function saveRec(e){
  e.preventDefault();
  const t=curTrain(),m=curMoves(),kd=$('tDate').value||today(),out=[];let first=null;
  if(!t||!m.length){alert('Pilih KA dan stasiun terlebih dahulu.');return}
  if(m.length===2&&m[0].blb){
    const a0=$('a_0').value,a1=$('a_1').value;
    if(a0&&a1&&dayNum($('p_1').value||kd)*1440+toMin(a1)<dayNum($('p_0').value||kd)*1440+toMin(a0)){alert('Jam keberangkatan tidak boleh lebih awal dari jam kedatangan.');return}
    if(a1&&!a0&&!confirm('Kedatangan belum diisi. Simpan keberangkatan saja?'))return;
  }
  m.forEach((c,i)=>{
    const act=$('a_'+i).value;if(!act)return;
    const pd=$('p_'+i).value||kd,d=dev(kd,c.time,pd,act);
    const rec={id:Date.now()+i,trainNo:t.trainNo,trainName:t.trainName,station:c.station,type:c.type,schedTime:c.time,trainDate:kd,passDate:pd,actualTime:act,deviation:d};
    if(c.blb)rec.blb=true;
    recs=recs.filter(r=>!(r.trainNo===rec.trainNo&&r.trainDate===kd&&r.type===rec.type&&r.station===rec.station));
    recs.unshift(rec);
    out.push(c.type+' '+fmt(d));if(!first)first=pd;
  });
  if(!out.length){alert('Isi minimal satu jam aktual.');return}
  store.set('kai_history_records',recs);
  m.forEach((c,i)=>{$('a_'+i).value=''});
  blb=false;showSched();pm={};$('hDateIn').value=first;refresh();renderHist();toast('KA '+t.trainNo+': '+out.join(', ')+' mnt tersimpan');
}
const pdOf=r=>r.passDate||r.trainDate;
const dayRecs=d=>recs.filter(r=>pdOf(r)===d);
function renderHist(){
  const d=$('hDateIn').value||today(),list=dayRecs(d);
  
  $('hBody').innerHTML=list.length?list.map(r=>{
    const c=r.deviation<=2?'ok':r.deviation<=5?'wn':'bad';
    return `<tr><td><b>${esc(r.trainNo)}</b><div class="sub">${esc(r.trainName)}</div><div class="sub mono">Tgl KA: ${esc(r.trainDate)} · Lewat: ${esc(pdOf(r))}</div></td><td>${esc(r.station)}</td><td><span class="pill ty">${r.type}</span>${r.blb?' <span class="pill wn" style="font-size:10px" title="Berhenti Luar Biasa">BLB</span>':''}</td><td class="mono">${r.schedTime}</td><td class="mono"><b>${r.actualTime}</b></td><td><span class="pill ${c}">(${fmt(r.deviation)})</span></td><td><button class="x" title="Hapus" onclick="delRec(${r.id})">🗑</button></td></tr>`}).join(''):'<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--mut)">Belum ada data untuk tanggal ini.</td></tr>';
  buildReport();
}
function delRec(id){recs=recs.filter(r=>r.id!==id);store.set('kai_history_records',recs);renderHist()}
function clearDay(){const d=$('hDateIn').value||today();if(confirm('Hapus semua catatan tanggal lewat '+d+'?')){recs=recs.filter(r=>pdOf(r)!==d);store.set('kai_history_records',recs);renderHist()}}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove()}
function exportCSV(){
  if(!recs.length){alert('Tidak ada data.');return}
  const q=v=>'"'+String(v).replace(/"/g,'""')+'"';
  let c='Tanggal KA,Tanggal Lewat,No KA,Nama KA,Stasiun,Gerak,Jam GAPEKA,Jam Aktual,Deviasi,Keterangan\n';
  recs.slice().reverse().forEach(r=>c+=[r.trainDate,pdOf(r),r.trainNo,r.trainName,r.station,r.type,r.schedTime,r.actualTime,fmt(r.deviation),r.blb?'BLB':''].map(q).join(',')+'\n');
  dl('Deviasi_KA_'+today()+'.csv',c,'text/csv;charset=utf-8');
}

// ---- Laporan
function saveCfg(){cfg={station:$('rSt').value,shift:$('rShift').value,date:$('rDate').value};store.set('kai_cfg',cfg);buildReport()}
function fmtDateID(v){const[y,m,d]=v.split('-').map(Number);return {day:DAYS[new Date(y,m-1,d).getDay()],date:String(d).padStart(2,'0')+' '+MON[m-1]+' '+y}}
function renderTracks(){
  $('tracks').innerHTML=tracks.map((t,i)=>`<div class="tr"><div class="tl">${esc(t.name)}</div><input value="${esc(t.status)}" placeholder="Kosong / terisi (mis. KA 12)" onchange="tr(${i},'status',this.value.trim()||'Kosong')"><button class="btn l" onclick="trK(${i})">Kosong</button></div>`).join('');
}
function tr(i,k,v){if(k!=='status')return;tracks[i].status=v;store.set('kai_tracks',tracks);renderTracks();buildReport()}
function trK(i){tracks[i].status='Kosong';store.set('kai_tracks',tracks);renderTracks();buildReport()}
function buildReport(){
  const dv=$('rDate').value||today(),f=fmtDateID(dv);
  $('rDay').textContent=f.day;
  const list=dayRecs(dv).slice().sort((a,b)=>a.id-b.id),g={};
  list.forEach(r=>(g[r.trainNo+'|'+r.trainDate]=g[r.trainNo+'|'+r.trainDate]||[]).push(r));
  const keys=Object.keys(g);
  $('bRep').textContent=list.length;updateFooter();
  const lines=keys.length?keys.map((k,i)=>{
    const ev=g[k].slice().sort((a,b)=>RANK[a.type]-RANK[b.type]);
    return `${i+1}.    ${g[k][0].trainNo}${ev.some(e=>e.blb)?' (BLB)':''} `+ev.map(e=>`${e.type} ${e.actualTime.replace(':','.')} (${fmt(e.deviation)})`).join(' ');
  }).join('\n'):'(Belum ada catatan pergerakan KA)';
  const tl=tracks.map(t=>`${t.name.padEnd(10)}: ${t.status}`).join('\n');
  $('out').value=`Berikut kami sampaikan laporan kedatangan dan keberangkatan KA di ${$('rSt').value||'-'}.

Hari        : ${f.day}
Tanggal     : ${f.date}
Jam         : ${$('rShift').value||'-'}

Kedatangan dan Keberangkatan KA
${lines}

Kondisi Emplasemen
${tl}

Demikian kami laporkan, Terima kasih.`;
}
async function copyRep(){
  const t=$('out').value;
  try{await navigator.clipboard.writeText(t)}catch(e){$('out').select();try{document.execCommand('copy')}catch(_){alert('Gagal menyalin, salin manual.');return}}
  toast('Laporan disalin ke clipboard');
}
function sendWA(){window.open('https://api.whatsapp.com/send?text='+encodeURIComponent($('out').value),'_blank')}
function printRep(){$('printArea').textContent=$('out').value;window.print()}

// ---- Master
function openMaster(){renderMaster();$('modal').classList.remove('hidden');loadServer()}
function closeMaster(){$('modal').classList.add('hidden')}
function setDirty(v){mDirty=v;store.set('kai_master_dirty',v);renderSync()}
function saveMaster(){store.set('kai_master_gapeka',master);setDirty(true);fillTrains(curTrain()&&curTrain().trainNo)}
function renderMaster(){
  const q=$('mSearch').value.toLowerCase();
  const l=master.map((t,i)=>({t,i})).filter(({t})=>!q||t.trainNo.toLowerCase().includes(q)||t.trainName.toLowerCase().includes(q));
  $('mList').innerHTML=l.length?l.map(({t,i})=>`<div class="mi"><div><b>KA ${esc(t.trainNo)}</b> <span class="sub">${esc(t.trainName)}</span><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${t.schedules.map(s=>`<span class="pill ty" style="font-size:11px">${esc(s.station)} ${s.type} ${esc(s.time)}</span>`).join('')}</div></div><button class="btn d" style="align-self:start;padding:5px 9px;font-size:12px" onclick="delMaster(${i})">Hapus</button></div>`).join(''):'<p class="sub" style="text-align:center;padding:20px">Tidak ada data.</p>';
  $('mCount').textContent=master.length+' KA';
}
function delMaster(i){if(confirm('Hapus KA '+master[i].trainNo+' dari master?')){master.splice(i,1);saveMaster();renderMaster()}}
function fmt24(el){
  let v=el.value.replace(/\D/g,'').slice(0,4);
  if(v.length>=3)v=v.slice(0,2)+':'+v.slice(2);
  el.value=v;
}
function addMaster(e){
  e.preventDefault();
  const no=$('nNo').value.trim(),name=$('nName').value.trim(),st=$('nSt').value.trim(),ty=$('nTy').value,tm=$('nTm').value;
  let t=master.find(x=>x.trainNo.toLowerCase()===no.toLowerCase());
  if(t){const s=t.schedules.find(x=>x.station.toLowerCase()===st.toLowerCase()&&x.type===ty);if(s)s.time=tm;else t.schedules.push({station:st,type:ty,time:tm})}
  else master.unshift({trainNo:no,trainName:name,schedules:[{station:st,type:ty,time:tm}]});
  saveMaster();renderMaster();$('nNo').value='';$('nName').value='';$('nTm').value='';$('addF').classList.add('hidden');toast('Master GAPEKA diperbarui');
}
// ---- Master GAPEKA di server (Netlify Database) — dibaca sama oleh semua browser & perangkat
const API_GAPEKA='/api/gapeka';
let srv={state:'idle',info:null};
const fmtSaved=t=>t?new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const sameMaster=a=>JSON.stringify(a)===JSON.stringify(master);
function renderSync(){
  const el=$('mSync');if(!el)return;
  const i=srv.info;let m,c='';
  if(srv.state==='loading')m='⏳ Memeriksa data di server…';
  else if(srv.state==='saving')m='⏳ Menyimpan ke server…';
  else if(srv.state==='error'){m='⚠ Server tidak dapat dihubungi. Memakai data yang tersimpan di perangkat ini'+(mDirty?' (belum tersimpan ke server).':'.');c='wn'}
  else if(!i)m='';
  else if(!i.ver){m=master.length?'⚠ Server belum punya Master GAPEKA. Tekan “Simpan Permanen ke Server” agar data ini dipakai semua perangkat.':'Server belum punya Master GAPEKA.';c='wn'}
  else if(mDirty){m='⚠ Ada perubahan di perangkat ini yang belum disimpan ke server. Data server: '+i.count+' KA, disimpan '+fmtSaved(i.savedAt)+'.';c='wn'}
  else {m='✅ Tersimpan permanen di server · '+i.count+' KA · disimpan '+fmtSaved(i.savedAt);c='ok'}
  el.textContent=m;el.className='sync '+c;el.classList.toggle('hidden',!m);
}
function adoptServer(r){
  const keep=curTrain()&&curTrain().trainNo;
  master=r.data;gVer=r.ver;store.set('kai_master_gapeka',master);store.set('kai_gapeka_ver',gVer);setDirty(false);
  fillTrains(keep);if(!$('modal').classList.contains('hidden'))renderMaster();
}
async function loadServer(){
  if(srv.state==='loading'||srv.state==='saving')return;
  srv.state='loading';renderSync();
  try{
    const res=await fetch(API_GAPEKA,{cache:'no-store'});if(!res.ok)throw 0;
    const r=await res.json();srv={state:'ok',info:{ver:r.ver,count:r.count,savedAt:r.savedAt}};
    if(r.ver&&validMaster(r.data)){
      if(sameMaster(r.data)){gVer=r.ver;store.set('kai_gapeka_ver',gVer);setDirty(false)}
      else if(!mDirty&&r.ver>gVer){adoptServer(r);toast('Master GAPEKA diperbarui dari server ('+r.data.length+' KA)')}
    }
  }catch(e){srv.state='error'}
  renderSync();
}
async function savePermanen(force){
  if(!master.length){alert('Master GAPEKA masih kosong.');return}
  if(srv.state==='saving')return;
  const prev=srv.state;srv.state='saving';renderSync();
  try{
    const res=await fetch(API_GAPEKA,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:master,baseVer:gVer,force:force===true})});
    const r=await res.json().catch(()=>({}));
    if(res.status===409){
      srv={state:'ok',info:{ver:r.ver,count:r.count,savedAt:r.savedAt}};renderSync();
      if(confirm('Master GAPEKA di server sudah diubah dari perangkat lain ('+r.count+' KA, disimpan '+fmtSaved(r.savedAt)+').\n\nTimpa dengan data di perangkat ini ('+master.length+' KA)?\n\nVersi server sebelumnya tetap tercatat sebagai riwayat.'))return savePermanen(true);
      return;
    }
    if(!res.ok)throw new Error(r.error||'Gagal menyimpan ke server.');
    gVer=r.ver;store.set('kai_gapeka_ver',gVer);srv={state:'ok',info:r};setDirty(false);
    toast('Tersimpan permanen di server: '+r.count+' KA');
  }catch(e){srv.state=prev==='saving'?'error':prev;renderSync();alert('Gagal menyimpan ke server: '+(e&&e.message?e.message:'periksa koneksi internet')+'\nData tetap tersimpan di perangkat ini.')}
}
async function reloadServer(){
  if(mDirty&&master.length&&!confirm('Ganti data di perangkat ini dengan data dari server?\nPerubahan yang belum disimpan ke server akan hilang (gunakan Ekspor JSON dulu bila perlu).'))return;
  srv.state='loading';renderSync();
  try{
    const res=await fetch(API_GAPEKA,{cache:'no-store'});if(!res.ok)throw 0;
    const r=await res.json();srv={state:'ok',info:{ver:r.ver,count:r.count,savedAt:r.savedAt}};
    if(!r.ver||!validMaster(r.data)){renderSync();alert('Server belum punya Master GAPEKA.');return}
    adoptServer(r);renderSync();toast('Data dimuat dari server: '+r.data.length+' KA');
  }catch(e){srv.state='error';renderSync();alert('Server tidak dapat dihubungi.')}
}
// Cadangan offline: unduh gapeka.js (opsional, tidak wajib lagi)
function exportPermanen(){
  if(!master.length){alert('Master GAPEKA masih kosong.');return}
  dl('gapeka.js','window.GAPEKA='+JSON.stringify({ver:mDirty?Date.now():gVer||Date.now(),data:master})+';\n','text/javascript');
}
function backupRec(){dl('Riwayat_KA_'+today()+'.json',JSON.stringify(recs),'application/json')}
function restoreRec(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{
    const p=JSON.parse(r.result),t=/^\d{4}-\d{2}-\d{2}$/,m=/^\d{2}:\d{2}$/;
    if(!Array.isArray(p)||!p.every(x=>x&&Number.isFinite(x.id)&&Number.isFinite(x.deviation)&&RANK[x.type]!==undefined&&t.test(x.trainDate)&&t.test(x.passDate||x.trainDate)&&m.test(x.actualTime)&&m.test(x.schedTime)&&typeof x.trainNo==='string'))throw 0;
    const ids=new Set(recs.map(x=>x.id));recs=recs.concat(p.filter(x=>!ids.has(x.id))).sort((a,b)=>b.id-a.id);
    store.set('kai_history_records',recs);renderHist();toast('Riwayat dipulihkan');
  }catch(e){alert('File cadangan tidak valid.')}ev.target.value=''};
  r.readAsText(f);
}
// Word (.docx) tanpa pustaka: ZIP tanpa kompresi
function crc32(b){let c=-1;for(const x of b){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^(0xEDB88320&-(c&1))}return (c^-1)>>>0}
function zip(files){
  const e=new TextEncoder(),out=[],dir=[];let off=0,size=0;
  const le=(...a)=>new Uint8Array(a.flatMap(([v,n])=>Array.from({length:n},(_,i)=>(v>>>8*i)&255)));
  for(const [name,text] of files){
    const n=e.encode(name),d=e.encode(text),meta=[[20,2],[0,2],[0,2],[0,2],[33,2],[crc32(d),4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
    const h=le([0x04034b50,4],...meta),c=le([0x02014b50,4],[20,2],...meta,[0,2],[0,2],[0,2],[0,4],[off,4]);
    out.push(h,n,d);dir.push(c,n);off+=h.length+n.length+d.length;size+=c.length+n.length;
  }
  const end=le([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[size,4],[off,4],[0,2]);
  return new Blob([...out,...dir,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function wordRep(){
  const x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const body=$('out').value.split('\n').map(l=>`<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${esc(l).replace(/&#39;/g,"'")}</w:t></w:r></w:p>`).join('');
  const blob=zip([
    ['[Content_Types].xml',x+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels',x+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml',x+`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`]
  ]);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Laporan_Dinas_'+($('rDate').value||today())+'.docx';document.body.appendChild(a);a.click();a.remove();
}
function exportJSON(){dl('Master_GAPEKA_'+today()+'.json',JSON.stringify(master,null,2),'application/json')}
function validMaster(a){return Array.isArray(a)&&a.length&&a.every(t=>t&&typeof t.trainNo==='string'&&typeof t.trainName==='string'&&Array.isArray(t.schedules)&&t.schedules.every(s=>s&&typeof s.station==='string'&&RANK[s.type]!==undefined&&/^\d{2}:\d{2}$/.test(s.time)))}
function importJSON(ev){
  const f=ev.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{const p=JSON.parse(r.result);if(!validMaster(p))throw new Error('Setiap KA wajib punya trainNo, trainName, dan schedules (station, type ls/dat/ber, time HH:MM).');master=p;saveMaster();renderMaster();toast('Impor berhasil: '+p.length+' KA')}catch(err){alert('Gagal impor: '+err.message)}ev.target.value=''};
  r.readAsText(f);
}

// ---- Util bulan
const curMonthStr=()=>today().slice(0,7);
const monthLabel=ym=>{const[y,m]=ym.split('-').map(Number);return MON[m-1]+' '+y};
const ymd=(y,m,d)=>y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
function shiftMonth(id,n,fn){
  const v=$(id).value||curMonthStr();let[y,m]=v.split('-').map(Number);m+=n;
  if(m<1){m=12;y--}if(m>12){m=1;y++}
  $(id).value=y+'-'+String(m).padStart(2,'0');fn();
}
const csvQ=v=>'"'+String(v).replace(/"/g,'""')+'"';
async function copyText(t,msg){
  try{await navigator.clipboard.writeText(t)}catch(e){
    const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();
    try{document.execCommand('copy')}catch(_){alert('Gagal menyalin, salin manual.');a.remove();return}a.remove();
  }
  toast(msg);
}

// ---- Rekap Bulanan
function monthGroups(ym){
  const g={};
  recs.filter(r=>pdOf(r).slice(0,7)===ym).forEach(r=>{
    const k=pdOf(r)+'|'+r.trainNo+'|'+r.trainDate;
    if(!g[k])g[k]={date:pdOf(r),no:r.trainNo,name:r.trainName,dev:r.deviation};
    else g[k].dev=Math.max(g[k].dev,r.deviation);
  });
  return Object.values(g);
}
const f1=v=>{const r=Math.round(v*10)/10;return (r>=0?'+':'')+r};
function rekapData(){
  const ym=$('mMonth').value||curMonthStr(),G=monthGroups(ym),n=G.length,ok=G.filter(x=>x.dev<=2).length,day={},ka={};
  const add=(o,x)=>{o.n++;if(x.dev<=2)o.ok++;o.sum+=x.dev;o.mx=Math.max(o.mx,x.dev)};
  G.forEach(x=>{
    add(day[x.date]=day[x.date]||{n:0,ok:0,sum:0,mx:-1e9},x);
    const k=ka[x.no]=ka[x.no]||{no:x.no,name:x.name,n:0,ok:0,sum:0,mx:-1e9};add(k,x);
  });
  return {ym,n,ok,late:n-ok,pct:n?ok/n*100:0,avg:n?G.reduce((a,x)=>a+x.dev,0)/n:0,mx:n?Math.max(...G.map(x=>x.dev)):0,day,ka:Object.values(ka).sort((a,b)=>b.n-a.n||a.no.localeCompare(b.no,undefined,{numeric:true}))};
}
const devCls=d=>d<=2?'ok':d<=5?'wn':'bad';
function buildRekap(){
  const R=rekapData(),[y,m]=R.ym.split('-').map(Number);
  $('rkTiles').innerHTML=[
    ['Total KA',R.n,''],['Tepat Waktu',R.ok,'ok'],['Terlambat',R.late,'bad'],
    ['Ketepatan Waktu',R.n?R.pct.toFixed(1)+'%':'-',''],['Rata² Deviasi',R.n?f1(R.avg)+' mnt':'-',''],['Deviasi Terbesar',R.n?fmt(R.mx)+' mnt':'-','']
  ].map(([l,v,c])=>`<div class="t ${c}"><span>${l}</span><b>${v}</b></div>`).join('');
  const days=Object.keys(R.day).sort();
  $('rkDay').innerHTML=days.length?days.map(d=>{
    const o=R.day[d],dd=+d.slice(8),wd=DAYS[new Date(y,m-1,dd).getDay()];
    return `<tr><td><b>${String(dd).padStart(2,'0')}</b> <span class="sub">${wd}</span></td><td>${o.n}</td><td>${o.ok}</td><td>${o.n-o.ok}</td><td>${(o.ok/o.n*100).toFixed(0)}%</td><td class="mono">${f1(o.sum/o.n)}</td><td><span class="pill ${devCls(o.mx)}">${fmt(o.mx)}</span></td></tr>`;
  }).join('')+`<tr class="tot"><td>Total</td><td>${R.n}</td><td>${R.ok}</td><td>${R.late}</td><td>${R.pct.toFixed(0)}%</td><td class="mono">${f1(R.avg)}</td><td><span class="pill ${devCls(R.mx)}">${fmt(R.mx)}</span></td></tr>`
  :`<tr><td colspan="7" class="empty">Belum ada data untuk ${monthLabel(R.ym)}.</td></tr>`;
  $('rkKa').innerHTML=R.ka.length?R.ka.map(o=>`<tr><td><b>${esc(o.no)}</b><div class="sub">${esc(o.name)}</div></td><td>${o.n}</td><td>${o.ok}</td><td>${o.n-o.ok}</td><td>${(o.ok/o.n*100).toFixed(0)}%</td><td class="mono">${f1(o.sum/o.n)}</td><td><span class="pill ${devCls(o.mx)}">${fmt(o.mx)}</span></td></tr>`).join('')
  :`<tr><td colspan="7" class="empty">Belum ada data untuk ${monthLabel(R.ym)}.</td></tr>`;
}
function rekapText(){
  const R=rekapData(),[y,m]=R.ym.split('-').map(Number);
  let t=`REKAP BULANAN PERJALANAN KA\n${$('rSt').value||'-'}\nPeriode : ${monthLabel(R.ym)}\n\n`;
  t+=`Total KA            : ${R.n}\nTepat waktu (≤2 mnt): ${R.ok}\nTerlambat (>2 mnt)  : ${R.late}\nKetepatan waktu     : ${R.n?R.pct.toFixed(1)+'%':'-'}\nRata-rata deviasi   : ${R.n?f1(R.avg)+' mnt':'-'}\nDeviasi terbesar    : ${R.n?fmt(R.mx)+' mnt':'-'}\n\nRincian per tanggal\n`;
  const days=Object.keys(R.day).sort();
  t+=days.length?days.map(d=>{const o=R.day[d];return `${d.slice(8)}/${String(m).padStart(2,'0')} : ${o.n} KA, tepat ${o.ok}, terlambat ${o.n-o.ok}, maks ${fmt(o.mx)}`}).join('\n'):'(Belum ada data)';
  t+='\n\nRincian per KA\n';
  t+=R.ka.length?R.ka.map(o=>`KA ${o.no} ${o.name} : ${o.n}x, tepat ${o.ok}, terlambat ${o.n-o.ok}, rata² ${f1(o.sum/o.n)}`).join('\n'):'(Belum ada data)';
  return t;
}
function rekapCSV(){
  const R=rekapData();if(!R.n){alert('Tidak ada data pada bulan ini.');return}
  let c='Tanggal,KA,Tepat,Terlambat,Ketepatan %,Rata-rata Deviasi,Maks Deviasi\n';
  Object.keys(R.day).sort().forEach(d=>{const o=R.day[d];c+=[d,o.n,o.ok,o.n-o.ok,(o.ok/o.n*100).toFixed(1),f1(o.sum/o.n),fmt(o.mx)].map(csvQ).join(',')+'\n'});
  c+='\nNo KA,Nama KA,Frekuensi,Tepat,Terlambat,Ketepatan %,Rata-rata Deviasi,Maks Deviasi\n';
  R.ka.forEach(o=>{c+=[o.no,o.name,o.n,o.ok,o.n-o.ok,(o.ok/o.n*100).toFixed(1),f1(o.sum/o.n),fmt(o.mx)].map(csvQ).join(',')+'\n'});
  dl('Rekap_Bulanan_KA_'+R.ym+'.csv',c,'text/csv;charset=utf-8');
}
const rekapCopy=()=>copyText(rekapText(),'Rekap bulanan disalin');
function rekapPrint(){document.body.classList.remove('pc');$('printArea').textContent=rekapText();window.print()}

// ---- Kalender Dinasan (5 PPKA, 4 PAP)
const SH={P:'Pagi',S:'Siang',M:'Malam',L:'Libur',C:'Cuti'},SHCYC=['P','S','M','L','C'],GRP=['PPKA','PAP'],WD=['Mg','Sn','Sl','Rb','Km','Jm','Sb'];
const DEFCAL=()=>({anchor:today().slice(0,8)+'01',hours:{P:'06.00-14.00',S:'14.00-22.00',M:'22.00-06.00'},
  groups:{PPKA:{pattern:['M','S','P','L','L'],names:[1,2,3,4,5].map(i=>'PPKA '+i)},PAP:{pattern:['M','S','P','L'],names:[1,2,3,4].map(i=>'PAP '+i)}},ov:{}});
function loadCal(){
  const d=DEFCAL(),s=store.get('kai_dinasan',null);if(!s||typeof s!=='object')return d;
  try{
    if(/^\d{4}-\d{2}-\d{2}$/.test(s.anchor))d.anchor=s.anchor;
    ['P','S','M'].forEach(k=>{if(s.hours&&typeof s.hours[k]==='string')d.hours[k]=s.hours[k]});
    GRP.forEach(g=>{const sg=s.groups&&s.groups[g];if(!sg)return;
      if(Array.isArray(sg.pattern)&&sg.pattern.length&&sg.pattern.every(c=>SH[c]))d.groups[g].pattern=sg.pattern;
      if(Array.isArray(sg.names))d.groups[g].names=d.groups[g].names.map((n,i)=>String(sg.names[i]||n))});
    if(s.ov&&typeof s.ov==='object')Object.keys(s.ov).forEach(k=>{if(SH[s.ov[k]])d.ov[k]=s.ov[k]});
  }catch(e){}
  return d;
}
let cal=loadCal();
// pindahkan pola bawaan lama ke Malam-Siang-Pagi, mulai tanggal 1 bulan ini
[['PPKA','P S M L L','M S P L L'],['PAP','P S M L','M S P L']].forEach(([g,lama,baru])=>{if(cal.groups[g].pattern.join(' ')===lama){cal.groups[g].pattern=baru.split(' ');cal.anchor=DEFCAL().anchor}});
store.set('kai_dinasan',cal);
const saveCal=()=>store.set('kai_dinasan',cal);
function calAuto(g,i,d){const p=cal.groups[g].pattern,n=p.length,t=dayNum(d)-dayNum(cal.anchor);return p[(((t+i)%n)+n)%n]}
const calCode=(g,i,d)=>cal.ov[g+'|'+i+'|'+d]||calAuto(g,i,d);
function cycleCell(g,i,d){
  const k=g+'|'+i+'|'+d,nx=SHCYC[(SHCYC.indexOf(calCode(g,i,d))+1)%SHCYC.length];
  if(nx===calAuto(g,i,d))delete cal.ov[k];else cal.ov[k]=nx;
  saveCal();renderCal();
}
function setName(g,i,v){cal.groups[g].names[i]=v.trim()||(g+' '+(i+1));saveCal();renderCal()}
function calHTML(edit){
  const ym=$('cMonth').value||curMonthStr(),[y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate(),td=today();
  let h=`<table class="cal${edit?' ed':''}"><thead><tr><th class="nm">Petugas</th>`;
  for(let d=1;d<=dim;d++){const w=new Date(y,m-1,d).getDay();h+=`<th class="${w===0||w===6?'we':''}${ymd(y,m,d)===td?' tdy':''}">${d}<br><span style="font-weight:400">${WD[w]}</span></th>`}
  h+='<th>P</th><th>S</th><th>M</th><th>Libur</th></tr></thead><tbody>';
  GRP.forEach(g=>{
    const names=cal.groups[g].names;
    h+=`<tr><td class="gh" colspan="${dim+5}">${g} · ${names.length} petugas</td></tr>`;
    names.forEach((nm,i)=>{
      const cnt={P:0,S:0,M:0,off:0};
      h+=`<tr><td class="nm">${edit?`<input class="nmi" value="${esc(nm)}" onchange="setName('${g}',${i},this.value)">`:esc(nm)}</td>`;
      for(let d=1;d<=dim;d++){
        const dt=ymd(y,m,d),c=calCode(g,i,dt),ov=!!cal.ov[g+'|'+i+'|'+dt];
        if(c==='P'||c==='S'||c==='M')cnt[c]++;else cnt.off++;
        h+=`<td class="sc s${c}"${edit?` onclick="cycleCell('${g}',${i},'${dt}')"`:''} title="${esc(nm)}: ${SH[c]}${ov?' (manual)':''}">${c}</td>`;
      }
      h+=`<td class="cn">${cnt.P}</td><td class="cn">${cnt.S}</td><td class="cn">${cnt.M}</td><td class="cn">${cnt.off}</td></tr>`;
    });
    h+=`<tr><td class="nm" style="font-weight:400;color:var(--mut)">Cakupan ${g}</td>`;
    for(let d=1;d<=dim;d++){
      const dt=ymd(y,m,d),miss=['P','S','M'].filter(s=>!names.some((_,i)=>calCode(g,i,dt)===s));
      h+=miss.length?`<td class="cw" title="Kosong: ${miss.map(s=>SH[s]).join(', ')}">⚠</td>`:'<td class="cok">✓</td>';
    }
    h+='<td colspan="4"></td></tr>';
  });
  return h+'</tbody></table>';
}
let calEdit=false;
function toggleCalEdit(){calEdit=!calEdit;renderCal();toast(calEdit?'Mode edit dinasan aktif':'Dinasan terkunci')}
function renderCal(){
  $('cTable').innerHTML=calHTML(calEdit);
  const b=$('cEditBtn');b.textContent=calEdit?'✅ Selesai Edit':'🔒 Terkunci · Edit Dinasan';b.className='btn '+(calEdit?'g':'l');
  $('cEditNote').classList.toggle('hidden',!calEdit);
  $('cLegend').innerHTML=SHCYC.map(k=>`<span><span class="chip s${k}">${k}</span> ${SH[k]}${cal.hours[k]?' '+esc(cal.hours[k]):''}</span>`).join('');
  renderCalToday();
}
function renderCalToday(){
  const d=today(),[y,m,dd]=d.split('-').map(Number);
  $('cTodayLbl').textContent=DAYS[new Date(y,m-1,dd).getDay()]+', '+dd+' '+MON[m-1]+' '+y;
  const who=(g,s)=>cal.groups[g].names.filter((_,i)=>calCode(g,i,d)===s).map(esc).join(', ')||'<span class="sub">—</span>';
  $('cToday').innerHTML=['P','S','M'].map(s=>`<tr><td><span class="chip s${s}">${s}</span> <b>${SH[s]}</b><div class="sub">${esc(cal.hours[s]||'')}</div></td><td>${who('PPKA',s)}</td><td>${who('PAP',s)}</td></tr>`).join('')
   +`<tr><td><span class="chip sL">L</span> <b>Libur / Cuti</b></td>`+GRP.map(g=>`<td>${cal.groups[g].names.filter((_,i)=>{const c=calCode(g,i,d);return c==='L'||c==='C'}).map(esc).join(', ')||'<span class="sub">—</span>'}</td>`).join('')+'</tr>';
}
function fillCalForm(){
  $('cAnchor').value=cal.anchor;$('cPatPPKA').value=cal.groups.PPKA.pattern.join(' ');$('cPatPAP').value=cal.groups.PAP.pattern.join(' ');
  ['P','S','M'].forEach(k=>$('cHr'+k).value=cal.hours[k]);
}
const parsePat=v=>v.toUpperCase().split(/[\s,;\-]+/).filter(Boolean);
function calSet(){
  const a=$('cAnchor').value;if(a)cal.anchor=a;
  GRP.forEach(g=>{const p=parsePat($('cPat'+g).value);if(p.length&&p.every(c=>SH[c]))cal.groups[g].pattern=p;else toast('Pola '+g+' tidak valid, gunakan kode P S M L C')});
  ['P','S','M'].forEach(k=>cal.hours[k]=$('cHr'+k).value.trim());
  saveCal();fillCalForm();renderCal();
}
function calClearOv(){if(!Object.keys(cal.ov).length){toast('Tidak ada penyesuaian manual');return}if(confirm('Hapus semua penyesuaian manual (tukar dinas/cuti)?')){cal.ov={};saveCal();renderCal()}}
function calReset(){if(confirm('Reset kalender ke pola default (termasuk nama petugas)?')){cal=DEFCAL();saveCal();fillCalForm();renderCal()}}
function calCSV(){
  const ym=$('cMonth').value||curMonthStr(),[y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate();
  let c=['Grup','Petugas'].concat(Array.from({length:dim},(_,i)=>i+1)).map(csvQ).join(',')+'\n';
  GRP.forEach(g=>cal.groups[g].names.forEach((nm,i)=>{c+=[g,nm].concat(Array.from({length:dim},(_,k)=>calCode(g,i,ymd(y,m,k+1)))).map(csvQ).join(',')+'\n'}));
  dl('Dinasan_'+ym+'.csv',c,'text/csv;charset=utf-8');
}
function calText(){
  const ym=$('cMonth').value||curMonthStr(),[y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate(),h=cal.hours;
  let t=`DINASAN ${monthLabel(ym)}\n${$('rSt').value||'-'}\nP=Pagi ${h.P}, S=Siang ${h.S}, M=Malam ${h.M}\n\n`;
  for(let d=1;d<=dim;d++){
    const dt=ymd(y,m,d),w=new Date(y,m-1,d).getDay();
    const part=g=>['P','S','M'].map(s=>s+' '+(cal.groups[g].names.filter((_,i)=>calCode(g,i,dt)===s).join('/')||'-')).join(', ');
    const off=GRP.flatMap(g=>cal.groups[g].names.filter((_,i)=>{const c=calCode(g,i,dt);return c==='L'||c==='C'}));
    t+=`${String(d).padStart(2,'0')} ${WD[w]} | PPKA: ${part('PPKA')} | PAP: ${part('PAP')}${off.length?' | Libur: '+off.join(', '):''}\n`;
  }
  return t.trim();
}
const calCopy=()=>copyText(calText(),'Dinasan disalin');
function calPrint(){
  const ym=$('cMonth').value||curMonthStr();
  $('printCal').innerHTML=`<h3>Kalender Dinasan ${monthLabel(ym)}</h3><div>${esc($('rSt').value||'')} · P=Pagi ${esc(cal.hours.P)}, S=Siang ${esc(cal.hours.S)}, M=Malam ${esc(cal.hours.M)}, L=Libur, C=Cuti</div><br>${calHTML(false)}`;
  const st=document.createElement('style');st.textContent='@page{size:A4 landscape;margin:10mm}';document.head.appendChild(st);
  document.body.classList.add('pc');
  const done=()=>{document.body.classList.remove('pc');st.remove();window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);window.print();
}

// ---- Menu samping
function toggleNav(force){
  const off=typeof force==='boolean'?force:!document.body.classList.contains('navoff');
  document.body.classList.toggle('navoff',off);
  $('navBtn').setAttribute('aria-expanded',String(!off));
  store.set('kai_navoff',off);
}
// ---- Init
toggleNav(!!store.get('kai_navoff',false));
$('tDate').value=today();$('hDateIn').value=today();
$('rDate').value=today();$('rSt').value=cfg.station;$('rShift').value=cfg.shift;
$('mMonth').value=curMonthStr();$('cMonth').value=curMonthStr();fillCalForm();
fillTrains();renderTracks();renderHist();tick();setInterval(tick,1000);
loadServer();
