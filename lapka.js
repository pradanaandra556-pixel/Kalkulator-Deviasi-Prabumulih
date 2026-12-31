// Tab LAPKA: dokumen yang diketik langsung, lalu unduh Word / print
(()=>{
const doc=$('lkDoc'),awal=store.get('kai_lapka',null);let diedit=!!(awal&&awal.edit);
const simpan=()=>store.set('kai_lapka',{html:doc.innerHTML,edit:diedit});
function buat(){
  const iso=today(),tgl=new Date(iso+'T00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'});
  const tp=perArah(taspat).flatMap(g=>g[1]).map(x=>`${esc(lokasi(x))} <b>kecepatan ${esc(x.kec)}</b>,`).join('<br>')||'Nihil';
  const p='style="margin:0"',sub='style="margin:0 0 0 18px"';
  return `<p ${p}><b>O.82</b></p><table style="width:100%;border-collapse:collapse;margin:8px 0 24px"><tr><td style="vertical-align:middle"><b><u>LAPORAN PERJALANAN KERETA API (LAPKA)</u><br>No. <span style="color:#c00">MANUAL</span>/LAPKA/PBM/${iso.slice(5,7)}/${iso.slice(0,4)}</b></td><td style="vertical-align:top;width:36%"><b><u>KA 3441F, BARAMEGANG,<br>Tgl ${tgl}</u><br>KA BRG Relasi SIG - GNM</b></td></tr></table>
<p ${p}>1. <b>MASINIS + KONDEKTUR + TKA</b> &nbsp;&nbsp;( &nbsp; ) ${tgl} dinas PBM – GNM (*)</p>
<p ${p}>2. <b>ASS. MASINIS + KONDEKTUR + TKA</b> ( &nbsp; ) ${tgl} dinas PBM – GNM (*)</p>
<p ${p}>3. <b>LOK</b></p><p ${sub}><b>RANGKAIAN</b></p><p ${sub}>Berat : _____ Ton</p>
<p ${p}>5. <b>TASPAT</b> :</p><p ${sub}>${tp}</p><p ${p}><br>6. Catatan lain dalam perjalanan : </p><p ${p}><br><br><br><br></p>
<table style="width:100%;border-collapse:collapse"><tr><td style="width:66%"><b><u>Petugas Schowing/TKA</u></b><br><br><br><br><br><b>................................<br>Nipp. </b></td><td><b><u>PPKA / PAP</u></b><br><br><br><br><br><b>................................<br>Nipp. </b></td></tr></table>`;
}
const isi=()=>{doc.innerHTML=buat();diedit=false;simpan()};
doc.addEventListener('input',()=>{diedit=true;simpan()});
window.lapkaBaru=()=>{if(!diedit||confirm('Ketikan Anda akan diganti dokumen baru. Lanjutkan?'))isi()};
window.lapkaBuka=()=>{if(!diedit)doc.innerHTML=buat()};
const utuh=()=>`<html><head><meta charset="utf-8"><title>LAPKA</title><style>@page{size:A4;margin:2.54cm}body{font:12pt "Times New Roman",serif}</style></head><body>${doc.innerHTML}</body></html>`;
window.lapkaWord=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',utuh()],{type:'application/msword'}));a.download=`LAPKA_${today()}.doc`;a.click()};
// Print langsung dari halaman ini (tanpa jendela baru)
window.lapkaCetak=()=>{
  const k=document.createElement('div'),g=document.createElement('style');k.id='lkPrint';k.innerHTML=doc.innerHTML;
  g.textContent='#lkPrint{display:none}@media print{@page{size:A4 portrait;margin:2.54cm}body{background:#fff!important;padding:0!important}body>*,html body>#printArea#printArea,html body>#printCal#printCal{display:none!important}html body>div#lkPrint#lkPrint{display:block!important;font:12pt "Times New Roman",serif;color:#000}#lkPrint table,#lkPrint td{border:0!important;background:none!important;padding:0;font:inherit;color:inherit}#lkPrint p{font:inherit}}';
  document.body.append(k,g);
  const bersih=()=>{k.remove();g.remove();removeEventListener('afterprint',bersih)};
  addEventListener('afterprint',bersih);setTimeout(bersih,60000);print();
};
if(diedit)doc.innerHTML=awal.html;else doc.innerHTML=buat();
})();
