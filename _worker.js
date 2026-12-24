const PK={master_gapeka:'train_no',kalender_config:'id',kalender_override:'key',riwayat:'id',laporan:'id'};
const bebas=t=>t==='riwayat'||t==='laporan';
const rec=r=>Number.isFinite(r.id)&&['ls','dat','ber'].includes(r.type)&&/^\d{2}:\d{2}$/.test(r.schedTime)&&/^\d{2}:\d{2}$/.test(r.actualTime)&&/^\d{4}-\d{2}-\d{2}$/.test(r.trainDate)&&Number.isFinite(r.deviation);
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const json=(b,status=200)=>Response.json(b,{status,headers:{'cache-control':'no-store'}});
const valid=o=>o&&Object.hasOwn(PK,o.t)&&o.row&&String(o.row[PK[o.t]]??'')&&(o.del||(o.t==='riwayat'?rec(o.row):o.t!=='master_gapeka'||(typeof o.row.train_name==='string'&&Array.isArray(o.row.schedules)&&o.row.schedules.every(s=>s&&typeof s.station==='string'&&['ls','dat','ber'].includes(s.type)&&/^\d{2}:\d{2}$/.test(s.time)))));
// Simpanan di memori: selama versi data sama, cek rutin hanya membaca 1 baris
let simpanan=null;
async function onRequestGet({env}){
  const ver=(await env.DB.prepare("SELECT data FROM rows WHERE t='meta' AND k='ver'").first())?.data;
  if(ver&&simpanan?.ver===ver)return json(simpanan.isi);
  const {results}=await env.DB.prepare('SELECT t,data,deleted FROM rows WHERE t<>\'meta\'').all();
  const rows={master_gapeka:[],kalender_config:[],kalender_override:[],riwayat:[],laporan:[]},init={m:false,c:false};
  for(const r of results){if(!bebas(r.t))init[r.t==='master_gapeka'?'m':'c']=true;if(!r.deleted)rows[r.t].push(JSON.parse(r.data))}
  if(ver)simpanan={ver,isi:{rows,init}};
  return json({rows,init});
}
async function onRequestPost({request,env}){
  if(!env.EDIT_PASSWORD||decodeURIComponent(request.headers.get('x-key')||'')!==env.EDIT_PASSWORD)return json({error:'Kata sandi salah'},401);
  const text=await request.text();
  if(text.length>2e6)return json({error:'Data terlalu besar'},413);
  let ops;try{ops=JSON.parse(text).ops}catch{}
  if(!Array.isArray(ops)||ops.length>20||!ops.every(valid))return json({error:'Data tidak valid'},400);
  const writes=[];
  for(const o of ops){
    const k=String(o.row[PK[o.t]]).toLowerCase();
    const cur=await env.DB.prepare('SELECT data,deleted FROM rows WHERE t=? AND k=?').bind(o.t,k).first();
    const now=cur&&!cur.deleted?canon(JSON.parse(cur.data)):null;
    if(now===(o.del?null:canon(o.row)))continue;
    if(!bebas(o.t)&&now!==(o.base?canon(o.base):null))return json({error:'conflict',key:k},409);
    if(cur)writes.push(env.DB.prepare('INSERT INTO history(t,k,data,deleted) VALUES(?,?,?,?)').bind(o.t,k,cur.data,cur.deleted));
    writes.push(env.DB.prepare('INSERT INTO rows(t,k,data,deleted) VALUES(?,?,?,?) ON CONFLICT(t,k) DO UPDATE SET data=excluded.data,deleted=excluded.deleted').bind(o.t,k,JSON.stringify(o.row),o.del?1:0));
  }
  if(writes.length){writes.push(env.DB.prepare("INSERT INTO rows(t,k,data,deleted) VALUES('meta','ver',?,0) ON CONFLICT(t,k) DO UPDATE SET data=excluded.data").bind(crypto.randomUUID()));await env.DB.batch(writes)}
  return json({ok:true});
}
export default{
  async fetch(request,env){
    if(new URL(request.url).pathname!=='/api/sync')return env.ASSETS.fetch(request);
    if(request.method==='GET')return onRequestGet({request,env});
    if(request.method==='POST')return onRequestPost({request,env});
    return json({error:'Metode tidak didukung'},405);
  }
};
