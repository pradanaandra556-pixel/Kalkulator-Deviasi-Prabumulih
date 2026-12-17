const {SUPABASE_URL:url,SUPABASE_ANON_KEY:key}=process.env;
const fs=require('fs');
if(!url||!key){
  // Tanpa konfigurasi Supabase, aplikasi tetap jalan dalam mode lokal (localStorage saja).
  console.warn('Peringatan: SUPABASE_URL dan SUPABASE_ANON_KEY belum diisi di Netlify. Sinkronisasi database dinonaktifkan.');
  fs.writeFileSync('config.js','window.SUPA={};\n');
}else{
  fs.writeFileSync('config.js','window.SUPA='+JSON.stringify({url,key})+';\n');
}
