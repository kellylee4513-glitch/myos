// 수동 테스트: npm run dev 실행 후  node scripts/try-skill.mjs [blog|reels|review-dm]
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const skillId = process.argv[2] ?? 'blog';

const inputs = {
  blog: { topic: '투자자산운용사 요약 PDF', keyword: '투운사 독학', goal: '요약 PDF를 광고 같지 않게 소개' },
  reels: { product: '투운사 요약 PDF', message: '두꺼운 책 대신 핵심만', length: '30초' },
  'review-dm': { product: '투운사 요약 PDF', customer: '구매 후 1주, 시험 2주 전', benefit: '' },
}[skillId];

const now = new Date().toISOString();
const body = {
  skillId,
  inputs,
  brain: [
    { id: 'b1', kind: 'brand', text: '더오를패스: 금융 자격증 독학자를 위한 요약 자료', updatedAt: now, enabled: true },
    { id: 'b2', kind: 'tone', text: '친근한 존댓말, 과장 없이 경험 위주로', updatedAt: now, enabled: true },
    { id: 'b3', kind: 'customer', text: '직장인 독학자, 시험 3~4주 전', updatedAt: now, enabled: true },
    { id: 'b4', kind: 'product', text: '투운사 요약 PDF: 3과목 핵심 개념·공식 정리', updatedAt: now, enabled: true },
  ],
  rules: [
    { id: 'r1', skillId, text: '책 내용 고정·수치 바꾸지 않기', version: 1, locked: true, createdAt: now },
    { id: 'r2', skillId, text: '구매 안내는 마지막 한 줄에만', version: 1, createdAt: now },
  ],
};

const res = await fetch(`${base}/api/skills/run`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
const json = await res.json();
console.log(`HTTP ${res.status}`);
if (json.output) {
  console.log(`provider=${json.provider} model=${json.model ?? '-'} credits=${json.creditsUsed} rules=${json.appliedRuleIds.join(',')}`);
  console.log('-'.repeat(40));
  console.log(json.output);
} else {
  console.log(JSON.stringify(json, null, 2));
}
