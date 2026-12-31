// Tab LAPKA: tiga dokumen yang diketik langsung (nomor urut otomatis), unduh Word / print
(()=>{
const JENIS={barang:['LAPKA Barang','kai_lapka'],penumpang:['LAPKA Penumpang','kai_lapka_pnp'],lkdr:['LKDR Kondektur','kai_lapka_kdr']};
const doc=$('lkDoc');let jenis=store.get('kai_lapka_jenis','barang'),diedit=false;
if(!JENIS[jenis])jenis='barang';
function buat(){
  const iso=today(),tgl=new Date(iso+'T00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'});
  const tp=perArah(taspat).flatMap(g=>g[1]).map(x=>`${esc(lokasi(x))} <b>kecepatan ${esc(x.kec)}</b>,`).join('<br>')||'Nihil';
  const kdr=jenis==='lkdr',judul=kdr?'LAPORAN KONDEKTUR (LKDR)':'LAPORAN PERJALANAN KERETA API (LAPKA)',kode=kdr?'LKDR':'LAPKA';
  const li=(n,isi)=>`<li style="margin:0"><b>${n}</b> ${isi}</li>`,dinas=`( &nbsp; ) ${tgl} dinas PBM – GNM (*)`;
  const awak=jenis==='barang'
    ?li('MASINIS + KONDEKTUR + TKA','&nbsp;'+dinas)+li('ASS. MASINIS + KONDEKTUR + TKA',dinas)
    :['MASINIS','ASS. MASINIS','KDR','TKA','PENGAWALAN','PENGAWALAN'].map(n=>li(n,dinas)).join('');
  return `<p style="margin:0"><b>O.82</b></p><table style="width:100%;border-collapse:collapse;margin:6pt 0 26pt"><tr><td style="vertical-align:middle;width:65%"><b><u>${judul}</u><br>No. <span style="color:#c00">MANUAL</span>/${kode}/PBM/${iso.slice(5,7)}/${iso.slice(0,4)}</b></td><td style="vertical-align:top;width:35%"><b><u>KA ${jenis==='barang'?'3441F, BARAMEGANG':'...., ....'},<br>Tgl ${tgl}</u><br>${jenis==='barang'?'KA BRG Relasi SIG - GNM':'KA PNP Relasi .... - ....'}</b></td></tr></table>
<ol style="margin:0;padding-left:.5cm;list-style:decimal">${awak}
${li('LOK','<br><b>RANGKAIAN</b><br>Berat : _____ Ton')}
${li('TASPAT',':<br>'+tp)}
<li style="margin:15pt 0 0">Catatan lain dalam perjalanan : </li></ol>
<p style="margin:0 0 12pt"><br></p><p style="margin:0 0 12pt"><br></p><p style="margin:0 0 12pt"><br></p>
<table style="width:100%;border-collapse:collapse"><tr><td style="width:69%"><b><u>Petugas Schowing/TKA</u></b><br><br><br><br><br><br><b>................................<br>Nipp. </b></td><td><b><u>PPKA / PAP</u></b><br><br><br><br><br><br><b>................................<br>Nipp. </b></td></tr></table>`;
}
const simpan=()=>store.set(JENIS[jenis][1],{html:doc.innerHTML,edit:diedit});
function muat(){
  const s=store.get(JENIS[jenis][1],null);diedit=!!(s&&s.edit);doc.innerHTML=diedit?s.html:buat();
  $('lkJenis').innerHTML=Object.entries(JENIS).map(([k,[n]])=>`<button type="button" class="btn${k===jenis?'':' l'}" data-j="${k}">${n}</button>`).join('');
}
$('lkJenis').onclick=e=>{const j=e.target.dataset.j;if(!j)return;jenis=j;store.set('kai_lapka_jenis',j);muat()};
doc.addEventListener('input',()=>{diedit=true;simpan()});
window.lapkaBaru=()=>{if(!diedit||confirm('Ketikan di dokumen ini akan diganti dokumen baru. Lanjutkan?')){diedit=false;doc.innerHTML=buat();simpan()}};
window.lapkaBuka=()=>{if(!diedit)muat()};
const nama=()=>(jenis==='lkdr'?'LKDR':'LAPKA_'+jenis)+'_'+today();
window.lapkaWord=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',`<html><head><meta charset="utf-8"><title>${nama()}</title><style>@page{size:A4;margin:2.54cm}body{font:12pt "Times New Roman",serif}p,li,td{line-height:100%}p,ol{margin:0}li{line-height:106%}</style></head><body>${doc.innerHTML}</body></html>`],{type:'application/msword'}));a.download=nama()+'.doc';a.click()};
// Print: margin halaman 0 supaya browser tidak menambah judul, tanggal, dan alamat situs
window.lapkaCetak=()=>{
  const k=document.createElement('div'),g=document.createElement('style');k.id='lkPrint';k.innerHTML=doc.innerHTML;
  g.textContent='#lkPrint{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{background:#fff!important;padding:0!important;margin:0!important}body::before{display:none!important}body>*,html body>#printArea#printArea,html body>#printCal#printCal{display:none!important}html body>div#lkPrint#lkPrint{display:block!important;padding:2.75cm 2.54cm 2.54cm;font:12pt "Times New Roman",serif;color:#000}#lkPrint table,#lkPrint td{border:0!important;background:none!important;padding:0;font:inherit;color:inherit}#lkPrint p,#lkPrint li,#lkPrint ol{font:inherit;line-height:1.15;letter-spacing:0}#lkPrint td{vertical-align:top}#lkPrint li{line-height:1.27}}';
  document.body.append(k,g);
  const bersih=()=>{k.remove();g.remove();removeEventListener('afterprint',bersih)};
  addEventListener('afterprint',bersih);setTimeout(bersih,60000);print();
};
muat();
})();
