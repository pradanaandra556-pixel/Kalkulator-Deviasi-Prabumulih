// Tab LAPKA: tiga dokumen yang diketik langsung (nomor urut otomatis), unduh Word / print
(()=>{
const JENIS={barang:['LAPKA Barang','kai_lapka'],penumpang:['LAPKA Penumpang','kai_lapka_pnp']};
const doc=$('lkDoc');let jenis=store.get('kai_lapka_jenis','barang'),diedit=false;
if(jenis==='lkdr')jenis='penumpang';
if(!JENIS[jenis])jenis='barang';
const JUDUL={false:['LAPORAN PERJALANAN KERETA API (LAPKA)','LAPKA'],true:['LAPORAN KONDEKTUR (LKDR)','LKDR']};
const judulEl=()=>doc.querySelector('table u'),isKdr=()=>!!judulEl()&&judulEl().textContent.includes('LKDR');
// LKDR memakai dokumen LAPKA Penumpang yang sama: hanya judul dan nomornya yang berganti
function gantiKdr(){
  const u=judulEl();if(!u)return;const dari=isKdr(),[judul,kode]=JUDUL[!dari];
  u.textContent=judul;
  const w=document.createTreeWalker(u.closest('td'),NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();)n.data=n.data.replace('/'+JUDUL[dari][1]+'/','/'+kode+'/');
  diedit=true;simpan();tombol();
}
function tombol(){
  $('lkJenis').innerHTML=Object.entries(JENIS).map(([k,[n]])=>`<button type="button" class="btn${k===jenis?'':' l'}" data-j="${k}">${n}</button>`).join('')+(jenis==='penumpang'?`<button type="button" class="btn${isKdr()?'':' l'}" data-kdr="1" aria-pressed="${isKdr()}">LKDR Kondektur</button>`:'');
}
function buat(){
  const iso=today(),tgl=new Date(iso+'T00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'});
  const [judul,kode]=JUDUL[false];
  const li=(n,isi)=>`<li style="margin:0"><b>${n}</b> ${isi}</li>`,dinas=`( &nbsp; ) ${tgl} dinas PBM – GNM (*)`;
  const awak=jenis==='barang'
    ?li('MASINIS + KONDEKTUR + TKA','&nbsp;'+dinas)+li('ASS. MASINIS + KONDEKTUR + TKA',dinas)
    :['MASINIS','ASS. MASINIS','KDR','TKA','PENGAWALAN','PENGAWALAN'].map(n=>li(n,dinas)).join('');
  return `<p style="margin:0"><b>O.82</b></p><table style="width:100%;border-collapse:collapse;margin:6pt 0 26pt"><tr><td style="vertical-align:middle;width:65%"><b><u>${judul}</u><br>No. <span style="color:#c00">MANUAL</span>/${kode}/PBM/${iso.slice(5,7)}/${iso.slice(0,4)}</b></td><td style="vertical-align:top;width:35%"><b><u>KA ${jenis==='barang'?'3441F, BARAMEGANG':'...., ....'},<br>Tgl ${tgl}</u><br>${jenis==='barang'?'KA BRG Relasi SIG - GNM':'KA PNP Relasi .... - ....'}</b></td></tr></table>
<ol style="margin:0;padding-left:.5cm;list-style:decimal">${awak}
${li('LOK','<br><b>RANGKAIAN</b><br>Berat : _____ Ton')}
${li('TASPAT',':<br><br>')}
<li style="margin:15pt 0 0">Catatan lain dalam perjalanan : </li></ol>
<p style="margin:0 0 12pt"><br></p><p style="margin:0 0 12pt"><br></p><p style="margin:0 0 12pt"><br></p>
<table style="width:100%;border-collapse:collapse"><tr><td style="width:69%"><b><u>Petugas Schowing/TKA</u></b><br><br><br><br><br><br><b>................................<br>Nipp. </b></td><td><b><u>PPKA / PAP</u></b><br><br><br><br><br><br><b>................................<br>Nipp. </b></td></tr></table>`;
}
const simpan=()=>store.set(JENIS[jenis][1],{html:doc.innerHTML,edit:diedit});
function muat(){
  const s=store.get(JENIS[jenis][1],null);diedit=!!(s&&s.edit);doc.innerHTML=diedit?s.html:buat();
  tombol();
}
$('lkJenis').onclick=e=>{if(e.target.dataset.kdr)return gantiKdr();const j=e.target.dataset.j;if(!j)return;jenis=j;store.set('kai_lapka_jenis',j);muat()};
doc.addEventListener('input',()=>{diedit=true;simpan()});
// Enter selalu membuat nomor baru. Hapus (backspace) di awal baris bernomor: nomornya hilang, barisnya tetap
doc.addEventListener('beforeinput',e=>{
  const enter=e.inputType==='insertParagraph';
  if(!enter&&e.inputType!=='deleteContentBackward')return;
  const s=getSelection();if(!s.rangeCount||!s.isCollapsed)return;
  const r=s.getRangeAt(0),n=r.startContainer,li=(n.nodeType===1?n:n.parentElement).closest('li');
  if(!li||!doc.contains(li))return;
  const a=document.createRange();a.selectNodeContents(li);
  if(enter){
    a.setStart(r.startContainer,r.startOffset);
    const b=document.createElement('li');b.style.cssText=li.style.cssText;b.style.display='';b.style.margin='0';b.append(a.extractContents());
    for(const x of [li,b])if(!x.textContent&&!x.querySelector('br'))x.append(document.createElement('br'));
    li.after(b);s.collapse(b,0);
  }else{
    a.setEnd(r.startContainer,r.startOffset);
    if(li.style.display==='block'||a.toString()||a.cloneContents().querySelector('br'))return;
    li.style.display='block';
  }
  e.preventDefault();diedit=true;simpan();
});
// Untuk Word / print: baris tanpa nomor jadi paragraf biasa, nomor berikutnya tetap berurutan
function isi(){
  const d=doc.cloneNode(true);
  d.querySelectorAll('ol').forEach(ol=>{
    const hasil=document.createDocumentFragment();let daftar=null,no=ol.start;
    [...ol.children].forEach(li=>{
      if(li.style.display==='block'){
        const p=document.createElement('p');p.style.cssText='margin:0 0 0 .5cm';p.innerHTML=li.innerHTML||'<br>';hasil.append(p);daftar=null;
      }else{
        if(!daftar){daftar=ol.cloneNode(false);daftar.start=no;hasil.append(daftar)}
        daftar.append(li);no++;
      }
    });
    ol.replaceWith(hasil);
  });
  return d.innerHTML;
}
// Format teks: jenis huruf, ukuran, warna, jarak baris
let pilih=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&doc.contains(s.anchorNode))pilih=s.getRangeAt(0).cloneRange()});
window.lapkaFormat=(apa,nilai)=>{
  if(!nilai)return;doc.focus();
  if(pilih){const s=getSelection();s.removeAllRanges();s.addRange(pilih)}
  if(apa==='spasi'){
    const r=getSelection().getRangeAt(0);
    const kena=[...doc.querySelectorAll('p,li,td')].filter(x=>r.intersectsNode(x));
    kena.forEach(x=>x.style.lineHeight=nilai);
  }else if(apa==='ukuran'){
    document.execCommand('styleWithCSS',false,false);document.execCommand('fontSize',false,'7');
    doc.querySelectorAll('font[size="7"]').forEach(x=>{x.removeAttribute('size');x.style.fontSize=nilai+'pt'});
  }else if(apa==='tebal')document.execCommand('bold');
  else{document.execCommand('styleWithCSS',false,true);document.execCommand(apa==='warna'?'foreColor':'fontName',false,nilai)}
  diedit=true;simpan();
};
// Di tab LAPKA, Ctrl+P mencetak dokumennya saja
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'&&!$('pLk').classList.contains('hidden')){e.preventDefault();lapkaCetak()}});
window.lapkaBaru=()=>{if(!diedit||confirm('Ketikan di dokumen ini akan diganti dokumen baru. Lanjutkan?')){diedit=false;doc.innerHTML=buat();simpan()}};
window.lapkaMuat=muat;
window.lapkaBuka=()=>{muat();if(window.sinkron)sinkron()};
const nama=()=>(isKdr()&&jenis==='penumpang'?'LKDR':'LAPKA_'+jenis)+'_'+today();
window.lapkaWord=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',`<html><head><meta charset="utf-8"><title>${nama()}</title><style>@page{size:A4;margin:2.54cm}body{font:12pt "Times New Roman",serif}p,li,td{line-height:100%}p,ol{margin:0}li{line-height:106%}</style></head><body>${isi()}</body></html>`],{type:'application/msword'}));a.download=nama()+'.doc';a.click()};
// Print: margin halaman 0 supaya browser tidak menambah judul, tanggal, dan alamat situs
window.lapkaCetak=()=>{
  const k=document.createElement('div'),g=document.createElement('style');k.id='lkPrint';k.innerHTML=isi();
  g.textContent='#lkPrint{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{background:#fff!important;padding:0!important;margin:0!important}body::before{display:none!important}body>*,html body>#printArea#printArea,html body>#printCal#printCal{display:none!important}html body>div#lkPrint#lkPrint{display:block!important;padding:2.75cm 2.54cm 2.54cm;font:12pt "Times New Roman",serif;color:#000}#lkPrint table,#lkPrint td{border:0!important;background:none!important;padding:0;font:inherit;color:inherit}#lkPrint p,#lkPrint li,#lkPrint ol{font:inherit;line-height:1.15;letter-spacing:0}#lkPrint td{vertical-align:top}#lkPrint li{line-height:1.27}}';
  document.body.append(k,g);
  const bersih=()=>{k.remove();g.remove();removeEventListener('afterprint',bersih)};
  addEventListener('afterprint',bersih);setTimeout(bersih,60000);print();
};
muat();
})();
