// 사용법: node scripts/gen-image.mjs <출력.png> <크기 1536x1024|1024x1024|1024x1536> <프롬프트파일> [참고이미지...]
// OpenAI 키는 네트워크 프록시가 자동으로 넣는다 (OPENAI_API_KEY 불필요).
// 실행 전: export NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt  (Node fetch가 프록시를 거치게 함)
import fs from 'node:fs';
import path from 'node:path';
const [out, size, promptFile, ...refs] = process.argv.slice(2);
const prompt = fs.readFileSync(promptFile, 'utf8');
const model = process.env.IMG_MODEL || 'gpt-image-2';
const quality = process.env.IMG_QUALITY || 'medium';
const bg = process.env.IMG_BG; // 'transparent' 지원 모델에서만
let res;
if (refs.length) {
  const fd = new FormData();
  fd.append('model', model); fd.append('prompt', prompt); fd.append('size', size); fd.append('quality', quality);
  if (bg) fd.append('background', bg);
  for (const r of refs) {
    const ext = path.extname(r).slice(1).replace('jpg', 'jpeg');
    fd.append('image[]', new Blob([fs.readFileSync(r)], { type: 'image/' + ext }), path.basename(r));
  }
  res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: 'Bearer proxy-injected' }, body: fd });
} else {
  res = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST',
    headers: { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, size, quality, ...(bg ? { background: bg } : {}) }) });
}
const j = await res.json();
if (!res.ok) { console.error(res.status, JSON.stringify(j.error || j)); process.exit(1); }
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, 'base64'));
console.log('saved', out, j.usage ? JSON.stringify(j.usage) : '');
