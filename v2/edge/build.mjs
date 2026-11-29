// Edge Function 번들: 우리 코드만 묶고 npm 패키지는 Deno npm: 으로 둔다.
import { build } from 'esbuild';
await build({
  entryPoints: ['edge/api.ts'], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022',
  outfile: 'edge/dist/api.js', minify: true, legalComments: 'none', charset: 'utf8',
  packages: 'external', mainFields: ['module', 'main'],
  banner: { js: "import process from 'node:process';globalThis.process=process;process.env.NEXT_PUBLIC_SUPABASE_URL??=process.env.SUPABASE_URL;" },
});
console.log('edge/dist/api.js');
