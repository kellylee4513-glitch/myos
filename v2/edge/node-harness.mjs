import http from 'node:http';
globalThis.Deno = { env: { get: k => process.env[k] }, serve: (h) => {
  http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await h(new Request('http://localhost:3300' + req.url, { method: req.method, headers: req.headers, body: ['GET','HEAD','OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  }).listen(3300, () => console.log('harness on 3300'));
} };
process.env.SUPABASE_URL ??= 'https://example.supabase.co';
await import('./dist/api.js');
