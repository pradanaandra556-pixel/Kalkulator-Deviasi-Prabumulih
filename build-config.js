const {SUPABASE_URL:url,SUPABASE_ANON_KEY:key}=process.env;
if(!url||!key){console.error('Isi SUPABASE_URL dan SUPABASE_ANON_KEY di Netlify');process.exit(1)}
require('fs').writeFileSync('config.js','window.SUPA='+JSON.stringify({url,key})+';\n');
