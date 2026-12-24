{
// 問題の読みこみ先。Googleスプレッドシートを「ウェブに公開（CSV）」したURLに変えることもできます。
const SOURCE = 'questions.csv';
const C = document.body.dataset; // key=記録の保存名（変えると記録が消える）, special=特訓の種類, label=ボタンの文字
const KEY = C.key;
const WT = { 1: 1, 2: 2.5, 3: 5 }; // 重点度ごとの出やすさ
const any = a => a[Math.floor(Math.random() * a.length)];
const YES = ['やるやん。今ちょっとドヤ顔したやろ？', 'お見事！ その調子で部屋も片づけよか。', 'さすがや。カンで当てたんやったら、正直に言うてや。', 'ええやん！ 本番もその顔でたのむで。', 'その調子や。お茶でも飲む？ いや、もう1問や。', '完ぺきや。出題者がくやしがってるで。'];
const NO = ['先にまちがえといて正解や。…ややこしいな。', 'ドンマイ。本番やなくてほんまよかったな。', '今の、問題文を最後まで読んだか？ 怒らへんから言うてみ。', 'ええまちがいや。これで3日は忘れへん。', '猫やったら寝てるとこや。起きてるだけえらい！', '出題者の思うつぼや。次はやり返したろ。'];
const END = p => p >= .8 ? 'あと一歩や！ 猫が片目あけて見てるで。' : p >= .5 ? '半分こえたで。伸びしろしかないやん。' : 'ここで転んだぶん、本番では転ばへん。復習ノートがパンパンや、もうけもんやで。';
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const blank = () => ({ stat: {}, note: {}, grad: {}, run: null });
// stat: 解いた記録 / note: 復習ノート（s=続けて正解した回数, due=次に出す日）/ grad: 卒業 / run: 途中の演習
const clean = o => { const b = blank(); if (!o || typeof o !== 'object') return b; for (const k of ['stat', 'note', 'grad']) if (o[k] && typeof o[k] === 'object') b[k] = o[k]; if (o.run && Array.isArray(o.run.ids)) b.run = o.run; return b; };
let S = blank(), Q = [], by = {}, noStore = false;
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { noStore = true; } };

function csv(t) {
  const rows = []; let r = [], f = '', quoted = false; t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else quoted = false; } else f += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; }
    else if (c !== '\r') f += c; }
  if (f || r.length) { r.push(f); rows.push(r); }
  const h = rows.shift().map(x => x.trim());
  return rows.map(x => Object.fromEntries(h.map((k, i) => [k, (x[i] || '').trim()]))).filter(x => x.id && x.question && x.answer);
}
const show = v => { for (const k of ['home', 'weak', 'play', 'end']) $(k).hidden = k !== v; document.body.classList.toggle('play', v !== 'home'); scrollTo(0, 0); };
const noted = () => Q.filter(q => S.note[q.id]);
const dueQ = () => noted().filter(q => S.note[q.id].due <= day());
const item = q => { const n = S.note[q.id], t = S.stat[q.id] || {};
  return `<details><summary>${esc(q.question)}</summary><p class="a">正解：${esc(q.answer)}</p>${t.last ? `<p class="x">前に選んだ答え：${esc(t.last)}</p>` : ''}${q.fig && !q.fig.includes(';') ? pic(q.figa || q.fig, q.alt).replace('<img', '<img class="mini" loading="lazy"') : ''}<p>${esc(q.explanation)}</p>${q.tip ? `<p class="tip"><b>覚え方</b>${esc(q.tip)}</p>` : ''}${n ? `<p class="sub">間違えた回数 ${Number(t.miss) || 0}回、続けて正解 ${Number(n.s) || 0}/3、次の復習 ${n.due <= day() ? '今日' : esc(n.due.slice(5).replace('-', '/'))}</p>` : ''}</details>`; };

function home() {
  S.run = null; save();
  const d = dueQ().length, all = noted();
  $('dueN').textContent = d; $('bDue').disabled = !d; $('bAll').hidden = !all.length;
  $('dueT').textContent = `ノートに${all.length}問、卒業${Q.filter(q => S.grad[q.id]).length}問` + (noStore ? '（この画面やと記録を残されへんねん）' : '');
  $('units').innerHTML = [...new Set(Q.map(q => q.field))].map(f => `<h3>${esc(f)}</h3>` + [...new Set(Q.filter(q => q.field === f).map(q => q.unit))].map(u => {
    const a = Q.filter(q => q.unit === u), k = a.filter(q => S.stat[q.id]?.good).length, hot = a.reduce((x, q) => x + +q.weight, 0) / a.length >= 2.6;
    return `<div class="unit"><span>${esc(u)}${hot ? '<span class="hot">重点</span>' : ''} <span class="sub">${k}/${a.length}問</span></span><div class="bar"><i style="width:${k / a.length * 100}%"></i></div><button data-u="${esc(u)}" aria-label="${esc(u)}を解く">解く</button></div>`; }).join('')).join('');
  $('note').innerHTML = all.length ? all.sort((a, b) => (S.stat[b.id]?.miss || 0) - (S.stat[a.id]?.miss || 0)).map(item).join('') : '<p style="margin-top:12px">まだ空っぽや。まずは「おまかせ10問」で腕だめししてみ。</p>';
  show('home');
}
// 雨温図をえがく。fig は「12か月の気温;12か月の降水量」
function chart(f) {
  const [t, p] = f.split(';').map(x => x.split(',').map(Number)), X = i => 48 + i * 29, Y = v => 150 - v * 3.2, P = v => 230 - v * .5;
  return `<figure><svg viewBox="0 0 440 262" role="img" aria-label="雨温図。気温は1月から順に${t.join('、')}℃、降水量は${p.join('、')}mm">
${[-20, 0, 20, 30].map(v => `<path d="M40 ${Y(v)}H400" stroke="var(--line)"/><text x="34" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${[0, 100, 200, 300].map(v => `<text x="406" y="${P(v) + 4}">${v}</text>`).join('')}
${p.map((v, i) => `<rect x="${X(i)}" y="${P(v)}" width="20" height="${v * .5}" fill="#4d8fd6"/><text x="${X(i) + 10}" y="248" text-anchor="middle">${i + 1}</text>`).join('')}
<path d="M40 230H400" stroke="var(--ink)"/><polyline points="${t.map((v, i) => (X(i) + 10) + ',' + Y(v)).join(' ')}" fill="none" stroke="#d8343f" stroke-width="3.5"/>
<text x="34" y="20" text-anchor="end">℃</text><text x="406" y="20">mm</text><text x="406" y="248">月</text></svg><figcaption>折れ線が気温、棒が降水量や。特徴をつかむためのモデル図やで。</figcaption></figure>`;
}
// fig フォルダの図。答え合わせのあとは、figa（答えをかきこんだ図）にさしかえる
const pic = (f, alt) => `<img src="fig/${encodeURIComponent(f)}.svg" width="440" height="250" alt="${esc(alt)}">`;

// ---- 弱点を得意に変える：テーマごとに、基本→標準→実戦の順で解く
const STEP = { 1: '基本', 2: '標準', 3: '実戦' };
const themes = () => { const m = new Map(); Q.filter(q => q.theme).sort((a, b) => a.id < b.id ? -1 : 1).forEach(q => m.set(q.theme, [...(m.get(q.theme) || []), q])); return m; };
function weak() {
  S.run = null; save(); const m = themes(); let done = 0;
  $('themes').innerHTML = [...m].map(([t, a]) => {
    const k = a.filter(q => S.stat[q.id]?.good).length, tried = a.some(q => S.stat[q.id]), win = k === a.length; if (win) done++;
    return `<div class="unit"><span>${esc(t)} <span class="sub">${k}/${a.length}問</span> <span class="lv${win ? ' win' : ''}">${win ? '得意！' : tried ? '特訓中' : 'これから'}</span></span><div class="bar"><i style="width:${k / a.length * 100}%"></i></div><button data-t="${esc(t)}" aria-label="${esc(t)}を特訓する">${win ? 'もう一度' : '特訓'}</button></div>`; }).join('');
  $('wSum').textContent = done === m.size ? `${done}テーマ、ぜんぶ得意になったで。弱点、どこ行ったん？` : `${m.size}テーマのうち、${done}テーマが得意になったで。`;
  show('weak');
}
function start(list, theme = '') { if (!list.length) return; S.run = { ids: (theme ? list : mix(list)).map(q => q.id), i: 0, ok: 0, bad: [], theme }; save(); ask(); }
// 不正解の選択肢が空で、正解に「→」がある問題は、並べ替え問題になる
const isOrd = q => !q.wrong1 && q.answer.includes('→');
const isSp = q => C.special === '並べ替え' ? isOrd(q) : q.tag === C.special;
let cur, opts, pick = [];
function ask() {
  const r = S.run; if (r.i >= r.ids.length) return finish();
  cur = by[r.ids[r.i]]; if (!cur) { r.i++; return ask(); }
  const o = isOrd(cur); pick = [];
  if (o) { const a = cur.answer.split('→'); do opts = mix(a); while (opts.join('→') === cur.answer); }
  else { opts = mix([cur.answer, cur.wrong1, cur.wrong2, cur.wrong3].filter(Boolean)); if (opts.every(x => /^[ア-エ]$/.test(x))) opts.sort(); }
  $('how').hidden = $('chk').hidden = !o; $('bChk').disabled = true;
  $('pos').textContent = `${r.i + 1} / ${r.ids.length}問`; $('un').textContent = r.theme ? `${r.theme}・${STEP[cur.step]}` : cur.unit; $('q').textContent = cur.question; $('fig').innerHTML = !cur.fig ? '' : cur.fig.includes(';') ? chart(cur.fig) : pic(cur.fig, cur.alt);
  $('opts').innerHTML = opts.map((t, i) => o ? `<button class="o" data-i="${i}" aria-pressed="false"><i></i><span>${esc(t)}</span></button>` : `<button data-i="${i}">${esc(t)}</button>`).join(''); $('fb').hidden = true; show('play');
}
function tap(i) {
  if (!$('fb').hidden) return;
  if (!isOrd(cur)) return answer(i);
  pick = pick.includes(i) ? pick.filter(x => x !== i) : [...pick, i];
  [...$('opts').children].forEach((b, k) => { const n = pick.indexOf(k); b.classList.toggle('on', n >= 0); b.setAttribute('aria-pressed', n >= 0); b.firstChild.textContent = n >= 0 ? n + 1 : ''; });
  $('bChk').disabled = pick.length < opts.length;
}
function answer(i) {
  if (!$('fb').hidden) return;
  const o = isOrd(cur), mine = o ? pick.map(k => opts[k]).join('→') : opts[i];
  const r = S.run, id = cur.id, good = mine === cur.answer, t = S.stat[id] ||= { n: 0, miss: 0 }, n = S.note[id]; let m = '';
  t.n++; t.good = good;
  if (good) { r.ok++;
    if (n && n.due <= day()) { n.s++;
      if (n.s >= 3) { delete S.note[id]; S.grad[id] = 1; m = '3回続けて正解や。ノートから卒業やで！'; }
      else { n.due = day(n.s === 1 ? 1 : 3); m = `続けて正解 ${n.s}/3。次は${n.s === 1 ? '明日' : '3日後'}に出すで。`; } }
    else if (n) m = '次の復習日まで日をあけて、もういっぺん確かめよか。';
  } else { t.miss++; t.last = mine; S.note[id] = { s: 0, due: day() }; delete S.grad[id]; r.bad.push(id); m = '復習ノートに入れといたで。'; }
  r.i++; save();
  if (o) { const a = cur.answer.split('→'); $('how').hidden = $('chk').hidden = true;
    [...$('opts').children].forEach((b, k) => { const c = a.indexOf(opts[k]), hit = pick[c] === k; b.disabled = true; b.className = 'o ' + (hit ? 'hit' : 'miss'); b.insertAdjacentHTML('beforeend', `<small>${hit ? '○' : '× 正しくは' + (c + 1) + '番'}</small>`); }); }
  else [...$('opts').children].forEach((b, k) => { b.disabled = true; if (opts[k] === cur.answer) { b.className = 'hit'; b.prepend('○ '); } else if (k === i) { b.className = 'miss'; b.prepend('× '); } });
  const calm = cur.tag === '静'; // まじめに向き合いたい話題では、ボケを出さない
  $('res').textContent = good ? '正解や！' : '惜しい、不正解や'; $('cheer').textContent = calm ? '' : any(good ? YES : NO); $('cheer').hidden = calm;
  $('ex').textContent = cur.explanation; $('tip').hidden = !cur.tip; $('tipT').textContent = cur.tip; $('nt').textContent = m;
  if (cur.figa) $('fig').innerHTML = pic(cur.figa, '答えをかきこんだ図。' + cur.alt);
  $('bLuck').hidden = !good; $('bNext').textContent = r.i < r.ids.length ? '次へ' : '結果を見る'; $('fb').hidden = false;
  $('bNext').focus({ preventScroll: true }); $('fb').scrollIntoView({ block: 'nearest' });
}
let after = home;
function finish() {
  const r = S.run, bad = r.bad.map(x => by[x]).filter(Boolean);
  $('eH').textContent = `${r.ids.length}問中 ${r.ok}問正解`;
  $('win').hidden = r.ok !== r.ids.length;
  $('eT').textContent = bad.length ? END(r.ok / r.ids.length) + ' 間違えた問題は復習ノートに入れといたから、今日のうちにもういっぺん解いてみ。' : '';
  $('eL').innerHTML = bad.map(item).join(''); after = r.theme ? weak : home; $('bHome').textContent = r.theme ? '弱点の一覧へ' : 'はじめの画面へ'; S.run = null; save(); show('end');
}
$('units').onclick = e => { const b = e.target.closest('button'); if (b) start(draw(Q.filter(q => q.unit === b.dataset.u), 10)); };
$('opts').onclick = e => { const b = e.target.closest('button'); if (b) tap(+b.dataset.i); };
$('bChk').onclick = () => answer();
$('bOrd').onclick = () => start(draw(Q.filter(isSp), 10));
$('bDue').onclick = () => start(dueQ());
$('bAll').onclick = () => start(noted());
$('bOrd').textContent = C.label;
// 重点度が高い問題、まだ解いてへん問題、よく間違える問題ほど出やすいくじ引き
const draw = (list, n) => { const w = q => { const t = S.stat[q.id]; return (WT[q.weight] || 1) * (t ? .3 + 2 * t.miss / t.n : 1.2); };
  return list.map(q => [Math.log(1 - Math.random()) / w(q), q]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]); };
$('bTen').onclick = () => { const a = draw(Q.filter(isSp), 3); start([...a, ...draw(Q.filter(q => !isSp(q)), 10 - a.length)]); };
$('bNext').onclick = ask; $('bQuit').onclick = () => S.run?.theme ? weak() : home(); $('bHome').onclick = () => after(); $('bBack').onclick = home; $('bWeak').onclick = weak;
$('themes').onclick = e => { const b = e.target.closest('button'); if (b) start([...themes().get(b.dataset.t)].sort((a, c) => a.step - c.step), b.dataset.t); };
$('bMix').onclick = () => start(draw(Q.filter(q => q.theme), 10));
$('bLuck').onclick = () => { S.note[cur.id] = { s: 0, due: day() }; delete S.grad[cur.id]; save(); $('nt').textContent = '復習ノートに入れといたで。'; $('bLuck').hidden = true; };
$('bOut').onclick = async () => { const c = $('code'); c.value = JSON.stringify({ stat: S.stat, note: S.note, grad: S.grad }); c.select(); try { await navigator.clipboard.writeText(c.value); $('ioMsg').textContent = 'コピーしたで。'; } catch (e) { $('ioMsg').textContent = '上の文字を全部選んでコピーしてな。'; } };
$('bIn').onclick = () => { try { const o = JSON.parse($('code').value); if (!o.stat || !o.note) throw 0;
    const n = clean(o); for (const k in n.note) if (typeof n.note[k]?.due !== 'string') delete n.note[k];
    S = n; home(); $('ioMsg').textContent = '読みこんだで。'; } catch (e) { $('ioMsg').textContent = '記録の文字がおかしいみたいや。全部コピーできてるか確かめてな。'; } };
addEventListener('keydown', e => { if (!$('play').hidden && $('fb').hidden && /^[1-9]$/.test(e.key) && opts[e.key - 1]) tap(e.key - 1); });
fetch(SOURCE).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { Q = csv(t); if (!Q.length) throw 0; by = Object.fromEntries(Q.map(q => [q.id, q])); $('msg').hidden = true; if (S.run && S.run.i < S.run.ids.length) ask(); else home(); })
.catch(() => { $('msg').textContent = '問題を読みこまれへんかったわ。電波を確かめて、ページを開き直してみてな。'; });
}
