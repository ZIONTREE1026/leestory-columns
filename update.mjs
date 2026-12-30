// 대구신문 오피니언 새글 목록(RSS)에서 이현숙 대표의 〈결혼이야기〉 칼럼을 찾아 columns.json 맨 앞에 넣는다.
// 국내 사이트이므로 국제결혼을 다룬 글은 넣지 않는다.
import { readFileSync, writeFileSync } from 'node:fs';
const RSS = process.env.RSS || 'https://www.idaegu.co.kr/rss/S1N7.xml';
const FILE = new URL('./columns.json', import.meta.url);
const SKIP = /국제\s?결혼|다문화|베트남|이주여성|결혼이민|외국인/;
const dec = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').trim();
const r = await fetch(RSS, { signal: AbortSignal.timeout(20000) });
if (!r.ok) throw new Error('RSS ' + r.status);
const xml = await r.text();
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
if (!items.length) throw new Error('RSS에 글이 없습니다. 주소나 모양이 바뀌었는지 확인하세요.');
const old = JSON.parse(readFileSync(FILE, 'utf8'));
const have = new Set(old.map(c => c.id)), add = [];
for (const it of items) {
  const g = t => dec((it.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || '');
  const title = g('title'), id = (g('link').match(/idxno=(\d+)/) || [])[1], date = g('pubDate').slice(0, 10);
  if (!/^\[결혼\s?이야기\]/.test(title) || !id || !/^\d{4}-\d\d-\d\d$/.test(date) || have.has(id)) continue;
  if (SKIP.test(title + g('description'))) { console.log('건너뜀(국제결혼):', title); continue; }
  add.push({ id, title: title.replace(/^\[결혼\s?이야기\]\s*/, ''), date }); have.add(id);
}
if (add.length) {
  const all = [...add, ...old].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  writeFileSync(FILE, JSON.stringify(all, null, 1) + '\n');
}
console.log('새 칼럼', add.length, '편');
