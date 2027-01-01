// Sinkron riwayat KA, status jalur, dan header laporan (gabung tiga arah: tidak menimpa data yang belum terkirim)
(()=>{
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
let seen=store.get('kai_seen2',{}),busy=false;
const simpan=()=>store.set('kai_seen2',seen);
// Dokumen LAPKA/LKDR yang sudah diketik ikut disinkron
const LK={lk_barang:'kai_lapka',lk_penumpang:'kai_lapka_pnp',lk_lkdr:'kai_lapka_kdr'};
const lapka=()=>Object.entries(LK).map(([id,k])=>{const s=store.get(k,null);return s&&s.edit?{id,v:{html:s.html,edit:true}}:null}).filter(Boolean);
const local=()=>{
  const m=new Map(recs.map(r=>['riwayat|'+r.id,{t:'riwayat',row:r}]));
  taspat.forEach(x=>m.set('laporan|'+x.id,{t:'laporan',row:x}));
  if(store.get('kai_tracks',null))m.set('laporan|tracks',{t:'laporan',row:{id:'tracks',v:tracks}});
  if(store.get('kai_cfg',null))m.set('laporan|cfg',{t:'laporan',row:{id:'cfg',v:{station:cfg.station,shift:cfg.shift}}});
  lapka().forEach(row=>m.set('laporan|'+row.id,{t:'laporan',row}));
  return m;
};
async function api(key,body){
  const r=await fetch('/api/sync',{method:body?'POST':'GET',cache:'no-store',headers:{'x-key':encodeURIComponent(key),'content-type':'application/json'},body:body&&JSON.stringify(body)});
  if(!r.ok)throw Error(r.status);return r.json();
}
async function sync(){
  if(busy)return;busy=true;
  try{
    const d=await api(''),key=store.get('kai_key','');
    if(!d.rows.riwayat)return;
    const server=new Map();['riwayat','laporan'].forEach(t=>d.rows[t].forEach(row=>server.set(t+'|'+row.id,{t,row})));
    const mine=local(),ops=[];let ubah=false;
    for(const k of new Set([...server.keys(),...mine.keys(),...Object.keys(seen)])){
      const a=mine.get(k),b=server.get(k),s=seen[k],av=a&&canon(a.row),bv=b&&canon(b.row);
      if(av===bv){if(av)seen[k]=av;else delete seen[k];continue}
      const diubahDiSini=s!==undefined?av!==s:!b;
      if(diubahDiSini){
        if(a)ops.push({k,t:a.t,row:a.row});
        else if(b)ops.push({k,t:b.t,row:b.row,del:true});
        else delete seen[k];
      }else{
        const [t,id]=k.split('|');ubah=true;
        if(t==='riwayat'){recs=recs.filter(r=>String(r.id)!==id);if(b)recs.push(b.row)}
        else if(id.startsWith('tp')){taspat=taspat.filter(x=>x.id!==id);if(b)taspat.push(b.row);store.set('kai_taspat',taspat);renderTaspat();buildReport()}
        else if(LK[id]){store.set(LK[id],b?b.row.v:null);lapkaMuat()}
        else if(id==='tracks'&&b){tracks=b.row.v;store.set('kai_tracks',tracks)}
        else if(id==='cfg'&&b){cfg={...cfg,...b.row.v};store.set('kai_cfg',cfg);$('rSt').value=cfg.station;$('rShift').value=cfg.shift}
        if(b)seen[k]=bv;else delete seen[k];
      }
    }
    if(ubah){
      // KA, tanggal, gerak, dan stasiun yang sama dari dua perangkat: pakai yang terbaru
      const ada=new Set();
      recs=recs.sort((a,b)=>b.id-a.id).filter(r=>{const k=[r.trainNo,r.trainDate,r.type,r.station].join('|');return ada.has(k)?false:ada.add(k)});
      store.set('kai_history_records',recs);renderTracks();renderHist();
    }
    simpan();
    if(key)for(let i=0;i<ops.length;i+=20){
      const b=ops.slice(i,i+20),kirim=x=>api(key,{ops:x.map(({k,...o})=>o)}),catat=x=>{x.forEach(o=>{if(o.del)delete seen[o.k];else seen[o.k]=canon(o.row)});simpan()};
      try{await kirim(b);catat(b)}
      catch(e){
        if(e.message!=='400')throw e;
        // Satu catatan yang ditolak server tidak boleh menahan data lain (termasuk taspat)
        for(const o of b){try{await kirim([o]);catat([o])}catch(x){console.warn('ditolak server',o.k)}}
      }
    }
  }catch(e){console.warn('sinkron riwayat',e)}finally{busy=false}
}
// Hemat kuota: cek server tiap 60 detik saat halaman dilihat; perubahan di perangkat ini dikirim dalam 5 detik
const tanda=()=>canon([recs,taspat,tracks,cfg.station,cfg.shift,lapka()]);let terakhir=tanda();
setInterval(()=>{const t=tanda();if(t!==terakhir){terakhir=t;sync()}},5000);
setInterval(()=>{if(!document.hidden)sync()},60000);
window.sinkron=sync;
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
sync();
})();
