// Google Vertex AI calls, against a local fake of its REST API: no credits spent.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ask, checkGoogle, choose, useGoogle } from '../src/main/cli/index.ts';

let server: Server;
const seen: { url: string; key: string; body: any }[] = [];
const sse = (o: object) => `data: ${JSON.stringify(o)}\r\n\r\n`;
const part = (text: string, thought = false) => sse({ candidates: [{ content: { role: 'model', parts: [{ text, ...(thought ? { thought } : {}) }] } }] });

before(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => (raw += d)).on('end', async () => {
      const body = JSON.parse(raw);
      seen.push({ url: req.url!, key: String(req.headers['x-goog-api-key']), body });
      const text = body.contents[0].parts.at(-1).text;
      if (req.headers['x-goog-api-key'] === 'AIza') {
        res.writeHead(401, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ error: { code: 401, message: 'API keys are not supported by this API. Expected OAuth2 access token' } }));
      }
      if (req.headers['x-goog-api-key'] !== 'good') {
        res.writeHead(400, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ error: { code: 400, message: 'API key not valid.' } }));
      }
      if (req.url!.includes(':generateContent')) return res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }));
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      if (text.includes('EMPTY')) return res.end(sse({ candidates: [{ finishReason: 'SAFETY' }] }));
      res.write(part('Thinking about it', true));
      res.write(part('Hello'));
      await new Promise((r) => setTimeout(r, 20));
      res.end(part(' world') + sse({ candidates: [{ finishReason: 'STOP' }] }));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as any;
  useGoogle({ key: 'good', base: `http://127.0.0.1:${port}` });
});
after(() => server.close());

test('google: streams the reply without thoughts, says what it is doing, key in a header and not the URL', async () => {
  choose({});
  const parts: string[] = [], steps: string[] = [];
  const r = await ask({ cli: 'google', prompt: 'Q', context: 'CTX', onText: (t) => parts.push(t), onStep: (s) => steps.push(s) });
  assert.equal(r, 'Hello world');
  assert.deepEqual(parts, ['Hello', 'Hello world']);
  assert.deepEqual(steps, ['thinking', 'writing']);
  const s = seen.at(-1)!;
  assert.equal(s.url, '/v1/publishers/google/models/gemini-4-hydrogen:streamGenerateContent?alt=sse');
  assert.equal(s.key, 'good');
  assert.deepEqual(s.body.contents[0].parts, [{ text: 'CTX\n\nQ' }]);
  assert.equal(s.body.tools, undefined); // no tools unless web
});

test('google: web turns on Search grounding; model and thinking come from Settings', async () => {
  choose({ model: 'gemini-x', effort: 'max' });
  await ask({ cli: 'google', prompt: 'Q', web: true });
  const s = seen.at(-1)!;
  assert.match(s.url, /models\/gemini-x:streamGenerateContent/);
  assert.deepEqual(s.body.tools, [{ googleSearch: {} }]);
  assert.deepEqual(s.body.generationConfig.thinkingConfig, { thinkingLevel: 'high' });
  choose({});
});

test('google: light jobs use the light model at most Medium; pictures go inline before the text', async () => {
  const png = join(mkdtempSync(join(tmpdir(), 'g-')), 'page.png');
  writeFileSync(png, 'PNGDATA');
  choose({ model: 'gemini-x', effort: 'max', light: 'gemini-small' });
  await ask({ cli: 'google', prompt: 'Look', images: [png], light: true });
  const s = seen.at(-1)!;
  assert.match(s.url, /models\/gemini-small:/);
  assert.deepEqual(s.body.generationConfig.thinkingConfig, { thinkingLevel: 'medium' });
  assert.deepEqual(s.body.contents[0].parts, [{ inlineData: { mimeType: 'image/png', data: Buffer.from('PNGDATA').toString('base64') } }, { text: 'Look' }]);
  choose({});
});

test('google: a bad key, an empty reply or no key is an error', async () => {
  useGoogle({ key: 'bad' });
  await assert.rejects(ask({ cli: 'google', prompt: 'Q' }), /400: API key not valid/);
  await assert.rejects(checkGoogle(), /API key not valid/);
  useGoogle({ key: 'AIza' });
  await assert.rejects(checkGoogle(), /bound to a service account/);
  useGoogle({ key: 'good' });
  await checkGoogle();
  await assert.rejects(ask({ cli: 'google', prompt: 'EMPTY' }), /no reply \(SAFETY\)/);
  useGoogle({ key: '' });
  await assert.rejects(ask({ cli: 'google', prompt: 'Q' }), /no API key/);
  useGoogle({ key: 'good' });
});
