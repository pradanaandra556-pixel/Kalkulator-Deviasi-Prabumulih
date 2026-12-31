// Tab LAPKA: formulir -> dokumen yang bisa diedit langsung, lalu unduh Word / cetak
(()=>{
const F=[['no','Nomor KA','3441F'],['nama','Nama KA','BARAMEGANG'],['tgl','Tanggal','','date'],['rel','Relasi KA BRG','SIG - GNM'],['dinas','Dinas (petak)','PBM – GNM'],['nolap','No. LAPKA (depan)','MANUAL'],['mas','Masinis + Kondektur + TKA',''],['ass','Ass. Masinis + Kondektur + TKA',''],['lok','Lok',''],['rang','Rangkaian',''],['berat','Berat (Ton)',''],['cat','Catatan lain',''],['petugas','Petugas Schowing/TKA',''],['nipp1','Nipp petugas',''],['ppka','Nama PPKA / PAP',''],['nipp2','Nipp PPKA / PAP','']];
$('lkForm').innerHTML=F.map(([k,l,p,t])=>`<div class="f"><label>${l}</label><input id="lk_${k}" type="${t||'text'}" placeholder="${p}"></div>`).join('')+
 `<div class="f"><label>Taspat yang dimasukkan</label><select id="lk_arah"><option value="">Semua arah</option>${ARAH.map(a=>`<option>${a}</option>`).join('')}</select></div>`;
const doc=$('lkDoc'),simpan=()=>{const f={};F.forEach(([k])=>f[k]=$('lk_'+k).value);f.arah=$('lk_arah').value;store.set('kai_lapka',{f,html:doc.innerHTML,edit:diedit})};
const awal=store.get('kai_lapka',{f:{tgl:today()}});let diedit=!!awal.edit;
Object.entries(awal.f).forEach(([k,v])=>{if($('lk_'+k))$('lk_'+k).value=v});
function buat(){
  const v=k=>esc($('lk_'+k).value.trim()),iso=$('lk_tgl').value||today(),d=new Date(iso+'T00:00'),panjang=d.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),arah=$('lk_arah').value;
  const tp=perArah(taspat).flatMap(g=>g[1]).filter(x=>!arah||x.jalur===arah).map(x=>`${esc(lokasi(x))} <b>kecepatan ${esc(x.kec)}</b>,`).join('<br>')||'Nihil';
  const p='style="margin:0"',sub='style="margin:0 0 0 18px"';
  return `<p ${p}><b>O.82</b></p><table style="width:100%;border-collapse:collapse;margin:8px 0 24px"><tr><td style="vertical-align:middle"><b><u>LAPORAN PERJALANAN KERETA API (LAPKA)</u><br>No. <span style="color:#c00">${v('nolap')||'MANUAL'}</span>/LAPKA/PBM/${iso.slice(5,7)}/${iso.slice(0,4)}</b></td><td style="vertical-align:top;width:36%"><b><u>KA ${v('no')}, ${v('nama')},<br>Tgl ${panjang}</u><br>KA BRG Relasi ${v('rel')}</b></td></tr></table>
<p ${p}>1. <b>MASINIS + KONDEKTUR + TKA</b> &nbsp;&nbsp;( ${v('mas')} ) ${panjang} dinas ${v('dinas')} (*)</p>
<p ${p}>2. <b>ASS. MASINIS + KONDEKTUR + TKA</b> ( ${v('ass')} ) ${panjang} dinas ${v('dinas')} (*)</p>
<p ${p}>3. <b>LOK</b> ${v('lok')}</p><p ${sub}><b>RANGKAIAN</b> ${v('rang')}</p><p ${sub}>Berat : ${v('berat')||'_____'} Ton</p>
<p ${p}>5. <b>TASPAT</b> :</p><p ${sub}>${tp}</p><p ${p}><br>6. Catatan lain dalam perjalanan : ${v('cat')}</p><p ${p}><br><br><br><br></p>
<table style="width:100%;border-collapse:collapse"><tr><td style="width:66%"><b><u>Petugas Schowing/TKA</u></b><br><br><br><br><br><b>${v('petugas')||'................................'}<br>Nipp. ${v('nipp1')}</b></td><td><b><u>PPKA / PAP</u></b><br><br><br><br><br><b>${v('ppka')||'................................'}<br>Nipp. ${v('nipp2')}</b></td></tr></table>`;
}
const isi=()=>{doc.innerHTML=buat();diedit=false;simpan()};
$('lkForm').addEventListener('input',e=>{
  if(e.target.id==='lk_no'){const t=master.find(x=>x.trainNo.toLowerCase()===e.target.value.trim().toLowerCase());if(t)$('lk_nama').value=t.trainName}
  if(diedit)simpan();else isi();
});
doc.addEventListener('input',()=>{diedit=true;simpan()});
window.lapkaBaru=()=>{if(!diedit||confirm('Ketikan langsung di dokumen akan diganti isi formulir. Lanjutkan?'))isi()};
window.lapkaBuka=()=>{if(!diedit)isi()};
const utuh=()=>`<html><head><meta charset="utf-8"><title>LAPKA KA ${esc($('lk_no').value)}</title><style>@page{size:A4;margin:2.54cm}body{font:12pt "Times New Roman",serif}</style></head><body>${doc.innerHTML}</body></html>`;
window.lapkaWord=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',utuh()],{type:'application/msword'}));a.download=`LAPKA_KA_${$('lk_no').value||'manual'}_${$('lk_tgl').value}.doc`;a.click()};
// Print langsung dari halaman ini (tanpa jendela baru)
window.lapkaCetak=()=>{
  const k=document.createElement('div'),g=document.createElement('style');k.id='lkPrint';k.innerHTML=doc.innerHTML;
  g.textContent='#lkPrint{display:none}@media print{@page{size:A4 portrait;margin:2.54cm}body{background:#fff!important;padding:0!important}body>*,html body>#printArea#printArea,html body>#printCal#printCal{display:none!important}html body>div#lkPrint#lkPrint{display:block!important;font:12pt "Times New Roman",serif;color:#000}#lkPrint table,#lkPrint td{border:0!important;background:none!important;padding:0;font:inherit;color:inherit}#lkPrint p{font:inherit}}';
  document.body.append(k,g);
  const bersih=()=>{k.remove();g.remove();removeEventListener('afterprint',bersih)};
  addEventListener('afterprint',bersih);setTimeout(bersih,60000);print();
};
// Pilihan nama dari Kalender Dinasan, tetap bisa diketik bebas
$('lk_ppka').setAttribute('list','lkNama');
$('lkForm').insertAdjacentHTML('beforeend','<datalist id="lkNama">'+Object.values(cal.groups).flatMap(x=>x.names||[]).map(n=>`<option value="${esc(n)}">`).join('')+'</datalist>');
if(diedit)doc.innerHTML=awal.html;else doc.innerHTML=buat();
})();
