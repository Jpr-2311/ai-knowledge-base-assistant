// Temporary diagnostic: never prints the key. Delete after use.
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';

const before = process.env.GEMINI_API_KEY;
const file = parse(readFileSync('.env')).GEMINI_API_KEY ?? '';
const key = before ?? file;
console.log('Set outside .env:', before !== undefined, '| length:', key.length, '| plain characters only:', /^[\x21-\x7e]+$/.test(key));

const base = 'https://generativelanguage.googleapis.com/v1beta/models';
const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': key };

async function check(label, url, body) {
  const res = await fetch(url, body ? { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) } : { headers });
  const data = await res.json().catch(() => null);
  console.log(label, res.status, data?.error?.message ?? 'OK');
}

await check('List models:', base);
await check('Embedding:  ', `${base}/gemini-embedding-2:batchEmbedContents`, {
  requests: [{ model: 'models/gemini-embedding-2', content: { parts: [{ text: 'hello' }] }, outputDimensionality: 768 }],
});
for (const model of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash']) {
  const started = Date.now();
  try {
    await check(`${model}:`, `${base}/${model}:generateContent`, { contents: [{ parts: [{ text: 'Say OK' }] }] });
  } catch (error) {
    console.log(`${model}:`, 'no response', error.name);
  }
  console.log(`  took ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
