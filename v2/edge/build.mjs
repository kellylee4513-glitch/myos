// Edge Function 번들: 우리 코드만 묶고 npm 패키지는 Deno npm: 으로 둔다.
import { build } from 'esbuild';
await build({
  entryPoints: ['edge/api.ts'], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022',
  outfile: 'edge/dist/api.js', minify: true, legalComments: 'none', charset: 'utf8',
  packages: 'external', mainFields: ['module', 'main'],
  // Supabase Edge 에서는 환경변수를 쓸 수 없고 읽기만 된다 → 우리 코드의 process.env 를 Deno.env 읽기로 바꾼다.
  define: { 'process.env': '__ENV' },
  banner: { js: "const __ENV=new Proxy({},{get:(_,k)=>typeof k!=='string'?undefined:(k==='NEXT_PUBLIC_SUPABASE_URL'?Deno.env.get('SUPABASE_URL'):Deno.env.get(k))});" },
});
console.log('edge/dist/api.js');
