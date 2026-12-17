const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const clamp = (v, a=0, b=1) => Math.min(Math.max(v, a), b);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- タイトルを1文字ずつに ---- */
let n = 0;
const title = $('#title');
title.setAttribute('aria-label', title.textContent.replace('|',''));
title.innerHTML = title.textContent.split('|')
  .map(line => [...line].map(c => `<span aria-hidden="true" style="--i:${n++}">${c}</span>`).join('')).join('<br>');

/* ---- ローディング ---- */
setTimeout(() => { $('#loader').classList.add('done'); document.body.classList.add('ready'); }, 1300);

/* ---- スクロールで登場 ---- */
const io = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('show'); io.unobserve(e.target);
}), {threshold:.12});
$$('.rv,.rv-line').forEach(el => io.observe(el));

/* ---- くつあと：内側（土ふまず）が向き合うように左右を反転 ---- */
const feet = $('#feet');
const SOLE = 'M52 6C80 6 95 32 94 66C93 98 62 106 62 130C62 140 66 146 70 150L24 150C22 130 8 108 8 74C8 38 24 8 52 6ZM24 163L71 163C80 176 84 192 80 204C74 220 62 226 49 226C33 226 20 214 20 198C20 186 22 173 24 163Z';
const grooves = [26,44,62,80,98,116,134,180,198,214].map(y => `M0 ${y}L25 ${y+7}L50 ${y}L75 ${y+7}L100 ${y}`).join('');
for (let i=0;i<6;i++){
  const left = i % 2 === 0;   // 画面の左がわの足
  feet.insertAdjacentHTML('beforeend',
    `<svg viewBox="0 0 100 232" style="top:${i*104}px;left:${left?14:104}px" aria-hidden="true">
      <g transform="${left ? 'matrix(1 0 0 -1 0 232)' : 'matrix(-1 0 0 -1 100 232)'}">
        <clipPath id="sole${i}"><path d="${SOLE}"/></clipPath>
        <path d="${SOLE}"/>
        <g clip-path="url(#sole${i})"><path d="${grooves}" fill="none" stroke="#fffdf6" stroke-width="5"/></g>
      </g></svg>`);
}

/* ---- スクロール連動（背景・船・文字） ---- */
let ticking = false;
function update(){
  ticking = false;
  const y = scrollY, vh = innerHeight, vw = innerWidth;
  $('header').classList.toggle('small', y > 80);
  $('#progress').style.width = y / (document.documentElement.scrollHeight - vh) * 100 + '%';
  // セクションが画面を通る割合 0→1
  const through = el => { const r = el.getBoundingClientRect(); return clamp((vh - r.top) / (vh + r.height)); };
  if (!calm){
    $('#heroBg').style.transform = `translateY(${Math.min(y,900)*.3}px) scale(${1 + Math.min(y,900)/4000})`;
    $$('.bgword').forEach(el => el.style.transform = `translateX(${(through(el.parentElement)-.5) * el.dataset.move * vw * 2}px)`);
    $$('[data-sail]').forEach(el => { const room = Math.max(0, el.parentElement.clientWidth - el.offsetWidth - 20), k = clamp(through(el.parentElement)*1.4-.2); el.style.setProperty('--x', (el.dataset.sail > 0 ? k*room + 10 : -(k*room + 10)) + 'px'); });
    $$('[data-slide]').forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      el.style.setProperty('--x', vw > 720 ? clamp((r.top - vh*.45)/vh) * el.dataset.slide * 500 + 'px' : '0px');
    });
    const sub = $('#bigsub'), s = clamp((vh - $('footer').getBoundingClientRect().top) / $('footer').offsetHeight);
    sub.style.setProperty('--x', (vw > 720 ? s * vw * .22 : 0) + 'px'); sub.style.setProperty('--y', (1-s)*60 + 'px');
  }
  const flow = $('#flow').getBoundingClientRect();
  $('#flow').style.setProperty('--p', clamp((vh*.7 - flow.top) / flow.height));
  const step = (vh*.85 - feet.getBoundingClientRect().top) / 104;
  $$('svg', feet).forEach((f,i) => f.classList.toggle('on', step > i));
  // いま見ている場所をメニューに表示
  let now = '';
  ['mission','ships','people','theater','quiz'].sort((a,b) => $('#'+a).offsetTop - $('#'+b).offsetTop).forEach(id => { if ($('#'+id).getBoundingClientRect().top < vh*.5) now = '#'+id; });
  $$('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === now));
}
const request = () => { if (!ticking){ ticking = true; requestAnimationFrame(update); } };
addEventListener('scroll', request, {passive:true});
addEventListener('resize', request);
addEventListener('load', request);
update();

/* ---- 画面切り替え（波） ---- */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const target = $(a.getAttribute('href')), w = $('#wipe');
  const jump = () => scrollTo({top: target.getBoundingClientRect().top + scrollY - (target.id === 'top' ? 112 : 74), behavior:'instant'});
  if (calm) return jump();
  w.classList.remove('run'); void w.offsetWidth; w.classList.add('run');
  setTimeout(jump, 620);
}));

/* ---- 写真カードの3D傾き ---- */
$$('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.transform = `perspective(700px) rotateY(${((e.clientX-r.left)/r.width-.5)*16}deg) rotateX(${-((e.clientY-r.top)/r.height-.5)*12}deg) scale(1.03)`;
  });
  el.addEventListener('pointerleave', () => el.style.transform = '');
});

/* ---- 濃い色の背景に あわ と 光 ---- */
$$('canvas.fx').forEach(cv => {
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const c = cv.getContext('2d');
  const dots = Array.from({length:16}, () => [Math.random(), Math.random(), Math.random()]);
  let visible = false;
  function draw(ms){
    if (!visible) return;
    const t = ms/1000, W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight;
    c.fillStyle = 'rgba(120,200,255,.05)';
    for (let i=0;i<4;i++){
      const x = W*i*.28 + Math.sin(t*.4+i*2)*90;
      c.beginPath(); c.moveTo(x,0); c.lineTo(x+90,0); c.lineTo(x+420,H); c.lineTo(x+150,H); c.fill();
    }
    c.strokeStyle = 'rgba(160,225,255,.35)'; c.lineWidth = 2;
    dots.forEach(([px,py,s]) => {
      const by = ((py*H - t*(20+s*50) - scrollY*s*.4) % H + H) % H;
      c.beginPath(); c.arc(px*W + Math.sin(t*2+py*20)*8, by, 2+s*7, 0, 7); c.stroke();
    });
    if (!calm) requestAnimationFrame(draw);
  }
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) requestAnimationFrame(draw);
  }).observe(cv);
});

/* ---- ポップアップ ---- */
const photo = {m1:'海を進む護衛艦',m2:'災害派遣で活動する隊員',m3:'各国の隊員',maya:'まや型',taigei:'たいげい型',p1:'哨戒機P-1',w1:'艦橋',w2:'機械を点検する隊員',w3:'料理をつくる隊員',cover:'図鑑の表紙',mogami:'護衛艦もがみ',izumo:'いずも型',hashidate:'はしだて型',us2:'救難飛行艇US-2'};
const src = key => $(`img[alt="${photo[key]}"]`).src;
const info = {
  m1:['日本の海を守る','m1','船や飛行機で、日本のまわりの海を毎日見守っているよ。あやしい船がいないか、空と海の両方からたしかめるんだ。'],
  m2:['災害のときの支援','m2','大きな地震や台風のとき、船で水や食べ物、車などを運ぶよ。写真の乗りもの「エアクッション艇（LCAC）」は、港がこわれていても砂浜から陸に上がれるんだ。'],
  m3:['世界の国々と協力','m3','ほかの国の船といっしょに訓練をするよ。ふだんから仲よくしておくと、こまったときに助け合えるんだ。'],
  d1:['海の見守り・物を運ぶ','maya','護衛艦は海を見守る船。輸送艦は、たくさんの人や車を運ぶ船だよ。'],
  d2:['海の中の調べ方','taigei','海の中は光がとどきにくいので、「ソナー」で音を聞いて、まわりのようすを調べるよ。'],
  d3:['飛行機とヘリのちがい','p1','飛行機は、速く遠くまで飛ぶのが得意。ヘリコプターは、空中で止まったり、せまい場所に降りたりするのが得意だよ。'],
  w1:['船を動かすしごと','w1','船を運転する部屋を「艦橋（かんきょう）」というよ。昼も夜も、こうたいで見はりをしているんだ。'],
  w2:['機械を整えるしごと','w2','エンジンや発電機の音、温度などを見て、こわれる前に気づくのが大切なんだ。'],
  w3:['食事をつくるしごと','w3','金曜日のカレーが有名！ 長い航海で曜日をわすれないため、ともいわれているよ。船ごとに味がちがうんだ。'],
  dummy:['じゅんび中だよ','cover','このページはカンプなので、リンク先はまだありません。']
};
const zukan = [
  ['mogami','護衛艦「もがみ」','少ない人数で動かせる、新しいタイプの護衛艦。'],
  ['izumo','いずも型','広い甲板から、ヘリコプターなどが飛び立つよ。'],
  ['maya','まや型','高性能レーダーで、空を広く見はる護衛艦。'],
  ['taigei','たいげい型','海の中にもぐる潜水艦。'],
  ['hashidate','はしだて型','お客さまをむかえる行事などに使う特務艇。'],
  ['p1','P-1','海を空から見はる哨戒機。'],
  ['us2','US-2','海の上に降りて人を助ける救難飛行艇。']
];
const dlg = $('#dlg'), body = $('#body');
let page = 0;
function showZukan(){
  const [key,name,text] = zukan[page];
  body.innerHTML = `<div class="gallery"><h3>${name}</h3><img src="${src(key)}" alt="${name}"><p>${text}</p></div>
    <div class="gnav"><button data-g="-1">← まえ</button><span>${page+1} / ${zukan.length}</span><button data-g="1">つぎ →</button></div>`;
}
function pop(key){
  if (key === 'zukan') showZukan();
  else if (key === 'day') body.innerHTML = '<h3>海で働く人の１日（れい）</h3><ul>' +
    ['06:00　起きる','08:00　港では、自衛艦旗をあげる','午前　訓練や船の手入れ','12:00　お昼ごはん（金曜日はカレーかも？）','午後　訓練や点検','日の入り　自衛艦旗をおろす','夜　航海中は、こうたいで見はり']
    .map((t,i) => `<li style="animation-delay:${i*.12}s">${t}</li>`).join('') + '</ul>';
  else {
    const [name,img,text] = info[key];
    const movie = {d1:2, d2:4, d3:3, m1:0}[key];
    body.innerHTML = `<h3>${name}</h3><img src="${src(img)}" alt=""><p>${text}</p>` +
      (movie === undefined ? '' : `<button class="watch" data-movie="${movie}">▶ 動画で見る</button>`);
  }
  dlg.showModal();
}
$$('[data-pop]').forEach(el => el.addEventListener('click', () => pop(el.dataset.pop)));
body.addEventListener('click', e => {
  const b = e.target.closest('[data-g]');
  if (b){ page = (page + +b.dataset.g + zukan.length) % zukan.length; showZukan(); }
});
$('#close').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$$('.shot img').forEach(img => img.parentElement.addEventListener('click', () => {
  body.innerHTML = `<h3>${img.alt}</h3><img src="${img.src}" alt="">`; dlg.showModal();
}));

/* ---- どうして？の答え ---- */
$('#reveal').onclick = e => e.currentTarget.classList.add('open');

/* ---- クイズ ---- */
const quiz = [
  ['船の設備を直すのはどんな人？','どんなしごとがあるか、考えてみよう！',['船を動かす人','料理の担当の人','整備する人'],2],
  ['海の中にもぐって活動する船は？','「海のなかで」を思い出そう！',['護衛艦','潜水艦','特務艇'],1],
  ['水の上でも離着陸できるのは？','写真をよく見てね！',['US-2','P-1','どちらでもない'],0],
  ['金曜日の食事として有名なのは？','食事をつくる人の大人気メニュー！',['ラーメン','おすし','カレー'],2]
];
let qi = 0, score = 0;
function showQuiz(){
  const [q,hint,list,ans] = quiz[qi];
  $('#q').textContent = q; $('#hint').textContent = hint;
  $('#result').textContent = ''; $('#next').hidden = true; $('#choices').innerHTML = '';
  list.forEach((label,i) => {
    const b = document.createElement('button');
    b.textContent = 'ABC'[i] + '　' + label;
    b.onclick = () => {
      $$('#choices button').forEach((x,j) => { x.disabled = true; if (j === ans) x.classList.add('ok'); });
      if (i === ans){ score++; $('#result').textContent = '⭕ せいかい！'; party(50); }
      else { b.classList.add('ng'); $('#result').textContent = '❌ ざんねん！ 黄色が正解だよ。'; }
      $('#next').hidden = false;
      $('#next').textContent = qi === quiz.length-1 ? '結果を見る →' : 'つぎの問題 →';
    };
    $('#choices').appendChild(b);
  });
}
$('#next').onclick = () => {
  if (qi >= quiz.length){ qi = 0; score = 0; return showQuiz(); }
  if (++qi < quiz.length) return showQuiz();
  $('#q').textContent = `${quiz.length}問中 ${score}問 せいかい！`;
  $('#hint').textContent = ''; $('#choices').innerHTML = '';
  $('#result').textContent = score === quiz.length ? '🏅 きみは海のものしり博士！' : '👍 もういちど挑戦してみよう！';
  $('#next').textContent = 'もういちど';
  party(120);
  stamp('quiz');
};
$('#start').onclick = () => { qi = 0; score = 0; showQuiz(); $('#qbox').scrollIntoView({block:'center'}); $('#qbox').animate([{scale:1},{scale:1.08},{scale:1}], 500); };
showQuiz();

/* ---- 紙ふぶき・あわ・汽笛 ---- */
function temp(cls, css, life){
  const el = document.createElement('i');
  el.className = cls; el.style.cssText = css;
  document.body.appendChild(el); setTimeout(() => el.remove(), life);
}
function party(count){
  if (calm) return;
  const colors = ['#ffe06a','#007db0','#139650','#ff6b6b','#7fd8ff'];
  for (let i=0;i<count;i++) temp('confetti', `left:${Math.random()*100}vw;background:${colors[i%5]};animation-delay:${Math.random()*.6}s`, 3400);
}
let last = 0;
addEventListener('pointermove', e => {
  if (calm || e.pointerType !== 'mouse' || e.timeStamp - last < 220) return;
  last = e.timeStamp;
  const s = 5 + Math.random()*13;
  temp('bubble', `left:${e.clientX}px;top:${e.clientY}px;width:${s}px;height:${s}px`, 1000);
});
let audio;
$('#horn').onclick = () => {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  [110,139].forEach(f => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = 'sawtooth'; o.frequency.value = f;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.12,t+.15);
    g.gain.setValueAtTime(.12,t+1.1); g.gain.linearRampToValueAtTime(0,t+1.6);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t+1.6);
  });
};

/* ================= 追加機能 ================= */

/* ---- 動画 ---- */
const movies = [
  ['https://www.mod.go.jp/msdf/sf/gallery/movie.html','海上自衛隊HP 動画ギャラリー「精強即応」','tqvQCZy9IcY','護衛艦もがみ','海上自衛隊HPへ'],
  ['https://taikyokai.or.jp/column/01-kantube/','艦Tubeってなに？ 艦の中の日常','DHS_6uC8PqU','艦橋','コラムを読む'],
  ['https://www.youtube.com/watch?v=d9FgO8oetr4','海上自衛隊 公式広報ビデオ','d9FgO8oetr4','いずも型','YouTubeで見る'],
  ['https://www.youtube.com/watch?v=BtlUSSpRILI','艦Tube　US-2で離水！','BtlUSSpRILI','救難飛行艇US-2','YouTubeで見る'],
  ['https://www.youtube.com/watch?v=Xsq7nKdtRk0','艦Tube　潜水艦の訓練に潜入してみた！','Xsq7nKdtRk0','たいげい型','YouTubeで見る']
];
const photoOf = alt => { const im = $(`img[alt="${alt}"]`); return im ? im.src : ''; };
const thumb = (id, alt) => `url("https://i.ytimg.com/vi/${id}/hqdefault.jpg"), url("${photoOf(alt)}")`;
function linkify(a, url){ a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
function makeVideo(a, url, title, id, alt, go){
  linkify(a, url);
  a.style.backgroundImage = thumb(id, alt);
  a.innerHTML = `<span class="play">▶</span><span class="go">${go} ↗</span><span class="label">${title}</span>`;
}
function select(i){
  const [url,title,id,alt,go] = movies[i];
  const a = document.createElement('a'); a.className = 'video';
  makeVideo(a, url, title, id, alt, go);
  $('#main').replaceChildren(a);
}
/* ---- 円形の回転スライド ---- */
(() => {
  const view = $('#ringView'), ring = $('#list'), dots = $('#cDots'), box = $('#carousel');
  const n = movies.length, step = 360 / n;
  let pos = 0;          // 何個ぶん回したか（マイナスもOK）
  let drag = null, moved = false;
  const cur = () => ((Math.round(pos) % n) + n) % n;

  movies.forEach(([url,title,id,alt],i) => {
    const a = document.createElement('a');
    linkify(a, url);
    a.draggable = false;
    a.style.setProperty('--ia', (i * step) + 'deg');
    a.style.backgroundImage = thumb(id, alt);
    a.innerHTML = `<span>${title}</span>`;
    a.addEventListener('click', e => {
      if (moved){ e.preventDefault(); return; }          // ドラッグ直後は開かない
      if (i !== cur()){ e.preventDefault(); goTo(i); }    // 前にない動画は、まず回して前に出す
    });
    ring.appendChild(a);
    const d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', (i+1) + 'つめの動画');
    d.addEventListener('click', () => goTo(i));
    dots.appendChild(d);
  });

  function layout(){
    const w = view.clientWidth;
    const cw = Math.max(110, Math.min(260, w * .34));              // カードの幅
    const r = Math.round((cw / 2) / Math.tan(Math.PI / n) + cw * .25); // 円の半径
    box.style.setProperty('--cw', cw + 'px');
    box.style.setProperty('--r', r + 'px');
    view.style.setProperty('--vh', Math.round(cw * 9 / 16 + 90) + 'px');
  }
  function render(){
    ring.style.setProperty('--a', (-pos * step) + 'deg');
    const c = cur();
    $$('a', ring).forEach((a,j) => {
      a.classList.toggle('on', j === c);
      const d = Math.cos(((j - pos) * step) * Math.PI / 180);   // 1=手前、-1=奥
      a.style.setProperty('--b', (.2 + .35 * (d + 1) / 2).toFixed(2));
      a.style.zIndex = Math.round((d + 1) * 10);
      a.style.pointerEvents = d < -.2 ? 'none' : '';
    });
    $$('button', dots).forEach((d,j) => d.classList.toggle('on', j === c));
  }
  function goTo(i){
    let diff = i - cur();
    if (diff >  n/2) diff -= n;                 // 近いほうに回る
    if (diff < -n/2) diff += n;
    pos = Math.round(pos) + diff;
    render(); select(cur());
  }
  const turn = k => { pos = Math.round(pos) + k; render(); select(cur()); };
  $('.c-arrow.prev', box).addEventListener('click', () => turn(-1));
  $('.c-arrow.next', box).addEventListener('click', () => turn(1));
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft'){ e.preventDefault(); turn(-1); }
    if (e.key === 'ArrowRight'){ e.preventDefault(); turn(1); }
  });

  // スワイプ・ドラッグで回す
  view.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, start: pos, id: e.pointerId }; moved = false;
  });
  view.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) > 6){ moved = true; view.classList.add('drag'); view.setPointerCapture(e.pointerId); }
    if (moved){ pos = drag.start - dx / (parseFloat(getComputedStyle(box).getPropertyValue('--cw')) * .7); render(); }
  });
  const end = e => {
    if (!drag) return;
    view.classList.remove('drag');
    if (moved){ pos = Math.round(pos); render(); select(cur()); setTimeout(() => moved = false, 0); }
    drag = null;
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);

  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(layout, 120); });
  layout(); render(); select(0);
})();
$$('.video[data-yt]').forEach(el => {
  const a = document.createElement('a'); a.className = el.className;
  makeVideo(a, 'https://www.youtube.com/watch?v=' + el.dataset.yt, el.dataset.title, el.dataset.yt, el.dataset.img, 'YouTubeで見る');
  el.replaceWith(a);
});
function toTheater(){ $('#theater').scrollIntoView({behavior:'smooth'}); }
$$('[data-goto]').forEach(b => b.onclick = toTheater);
body.addEventListener('click', e => {
  const b = e.target.closest('[data-movie]');
  if (b){ dlg.close(); const k = +b.dataset.movie; select(k); const d = $$('#cDots button')[k]; if (d) d.click(); toTheater(); }
});
// 同じフォルダに hero.mp4 があれば、トップ画像の代わりに流す
const hv = $('#heroVideo');
hv.addEventListener('loadeddata', () => hv.hidden = false);

/* ---- 写真フィルム ---- */
const filmNames = ['護衛艦もがみ','いずも型','まや型','たいげい型','哨戒機P-1','救難飛行艇US-2','はしだて型'];
$$('#film div').forEach((row,r) => {
  const list = r ? [...filmNames].reverse() : filmNames;
  [...list, ...list].forEach(alt => {
    const img = document.createElement('img');
    img.src = photoOf(alt); img.alt = '';
    img.onclick = () => { body.innerHTML = `<h3>${alt}</h3><img src="${img.src}" alt="">`; dlg.showModal(); };
    row.appendChild(img);
  });
});

/* ---- スタンプラリー ---- */
const stampList = {mission:'しごと', ships:'のりもの', theater:'どうが', game:'見はり', quiz:'クイズ'};
const got = new Set();
$('#stamps').innerHTML = Object.entries(stampList).map(([k,v]) => `<i data-s="${k}">${v}</i>`).join('');
function stamp(key){
  if (got.has(key)) return;
  got.add(key);
  const el = $(`[data-s="${key}"]`); el.classList.add('got'); el.innerHTML = `⚓<br>${stampList[key]}`;
  const badge = $('#stampBadge');
  badge.textContent = `スタンプ ${got.size}/5`;
  badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
  if (got.size === 5){ $('#certForm').hidden = false; $('#certMsg').textContent = '🎉 ぜんぶ集まった！ 名前を入れてね。'; party(150); }
}
$('#stampBadge').onclick = () => $('#cert').scrollIntoView({behavior:'smooth'});
['mission','ships','theater'].forEach(id => new IntersectionObserver(([e], o) => {
  if (e.isIntersecting){ stamp(id); o.disconnect(); }
}, {rootMargin:'-40% 0px -40% 0px'}).observe($('#'+id)));

$('#certForm').onsubmit = e => {
  e.preventDefault();
  const cv = $('#certCanvas'), c = cv.getContext('2d'), name = $('#name').value.trim() || 'たんけんたい';
  c.fillStyle = '#fffdf6'; c.fillRect(0,0,1000,700);
  c.strokeStyle = '#133c59'; c.lineWidth = 22; c.strokeRect(24,24,952,652);
  c.strokeStyle = '#e0b83a'; c.lineWidth = 6; c.strokeRect(52,52,896,596);
  c.drawImage($('.logo img'), 440, 80, 120, 120);
  c.textAlign = 'center';
  const text = (t,y,size,color='#133c59') => { c.fillStyle = color; c.font = `900 ${size}px "Zen Maru Gothic", sans-serif`; c.fillText(t,500,y,860); };
  text('うみのひみつ探検隊　認定証', 275, 52);
  text(name + '　どの', 375, 56, '#007db0');
  text('あなたは海のひみつをたんけんし', 455, 32);
  text('りっぱな隊員になったことを認定します', 505, 32);
  const d = new Date(); text(`${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`, 575, 28);
  text('※学内コンテスト用の制作物です（公式の認定証ではありません）', 628, 18, '#888');
  cv.hidden = false; $('#save').hidden = false; $('#save').href = cv.toDataURL('image/png');
  party(80);
};

/* ---- 見はりゲーム ---- */
const field = $('#field');
const targets = [
  ['ふね','護衛艦',18,40,'18%'], ['せんすいかん','潜水艦',72,66,'17%'], ['ひこうき','飛行機',62,17,'15%'],
  ['イルカ','🐬',33,76,null], ['うきわ','🛟',88,48,null]
];
[52,66,80,93].forEach((y,i) => field.insertAdjacentHTML('beforeend', `<i class="swell" style="top:${y}%;animation-delay:${-i}s"></i>`));
let found = 0;
const imgs = {'護衛艦':$('.floater').src, '潜水艦':$$('.dcard img')[1].src, '飛行機':$$('.dcard img')[2].src};
targets.forEach(([label,art,x,y,w]) => {
  const b = document.createElement('button');
  b.className = 'target'; b.setAttribute('aria-label', label);
  b.style.cssText = `left:${x}%;top:${y}%;${w ? '--w:'+w : ''}`;
  b.innerHTML = w ? `<img src="${imgs[art]}" alt="">` : art;
  b.onclick = e => {
    const r = field.getBoundingClientRect(), t = b.getBoundingClientRect();
    // 双眼鏡の中に見えているときだけ発見できる
    if (e.detail && Math.hypot(e.clientX-(r.left+lx), e.clientY-(r.top+ly)) > parseFloat(getComputedStyle(field).getPropertyValue('--r'))) return;
    if (b.classList.contains('found')) return;
    b.classList.add('found'); found++;
    $('#score').textContent = `${label}を発見！　${found} / 5`;
    if (found === 5){ field.classList.add('clear'); $('#score').textContent = '🏅 ぜんぶ発見！ 名見はり員だ！'; party(100); stamp('game'); }
  };
  field.appendChild(b);
});
field.insertAdjacentHTML('beforeend','<div class="scope"></div>');
let lx = 0, ly = 0;
function look(e){
  const r = field.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top;
  field.style.setProperty('--x', lx+'px'); field.style.setProperty('--y', ly+'px');
}
field.addEventListener('pointermove', look);
field.addEventListener('pointerdown', look);

/* ---- 潜航シーン ---- */
const sea = $('#sea'), g = sea.getContext('2d'), dive = $('#dive');
// 黒いイラストを好きな色にぬりかえる
function tint(src, color){
  const out = document.createElement('canvas'), im = new Image();
  im.onload = () => {
    out.width = im.width; out.height = im.height;
    const c = out.getContext('2d'); c.drawImage(im,0,0);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0,0,out.width,out.height);
  };
  im.src = src; return out;
}
const shipArt = tint(imgs['護衛艦'], '#10283f'), subArt = tint(imgs['潜水艦'], '#8fc4e8');
const many = count => Array.from({length:count}, () => [Math.random(), Math.random(), Math.random()]);
const bub = many(18), fishes = many(14);
let diving = false;
function drawSea(ms){
  if (!diving) return;
  const t = ms/1000, W = sea.clientWidth, H = sea.clientHeight;
  if (sea.width !== W) sea.width = W; if (sea.height !== H) sea.height = H;
  const r = dive.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
  const top = H * (.66 - p*1.6);
  const sky = g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#59b7f0'); sky.addColorStop(1,'#d8f3ff');
  g.fillStyle = sky; g.fillRect(0,0,W,H);
  if (top > 0 && shipArt.width){
    const w = Math.min(W*.5, 520), h = w*shipArt.height/shipArt.width;
    g.drawImage(shipArt, W*.1 + p*W, top - h + 8 + Math.sin(t*2)*3, w, h);
  }
  const water = g.createLinearGradient(0,Math.max(top,0),0,H);
  const deep = clamp(p*1.4), mixc = (a,b) => `rgb(${a.map((v,i) => v + (b[i]-v)*deep | 0)})`;
  water.addColorStop(0, mixc([30,150,215],[6,40,75])); water.addColorStop(1, mixc([5,75,130],[1,8,22]));
  g.fillStyle = water; g.beginPath(); g.moveTo(0,H);
  for (let x=0;x<=W+20;x+=20) g.lineTo(x, top + Math.sin(x*.015 + t*2)*12);
  g.lineTo(W,H); g.fill();
  const under = y => y > top + 20;
  g.fillStyle = 'rgba(130,200,255,.45)';
  fishes.forEach(([a,b,s]) => {
    const x = ((a*W + t*(40+s*60)) % (W+120)) - 60, y = b*H + Math.sin(t*3+a*9)*10, q = 8+s*14;
    if (!under(y)) return;
    g.beginPath(); g.ellipse(x,y,q,q*.42,0,0,7); g.fill();
    g.beginPath(); g.moveTo(x-q,y); g.lineTo(x-q*1.7,y-q*.6); g.lineTo(x-q*1.7,y+q*.6); g.fill();
  });
  if (p > .2 && subArt.width){
    const w = Math.min(W*.75, 780), h = w*subArt.height/subArt.width, k = clamp((p-.2)/.4);
    const x = -w + (W/2 + w/2) * (1-(1-k)**3) + clamp((p-.85)/.15)*W, y = H*.62 + Math.sin(t*1.3)*12;
    g.drawImage(subArt, x, y - h/2, w, h);
    if (p > .55) for (let i=0;i<4;i++){
      const q = (t*.5 + i/4) % 1;
      g.strokeStyle = `rgba(111,240,192,${1-q})`; g.lineWidth = 4;
      g.beginPath(); g.arc(x+w/2, y, q*Math.max(W,H)*.6, 0, 7); g.stroke();
    }
  }
  g.strokeStyle = 'rgba(220,245,255,.55)'; g.lineWidth = 2;
  bub.forEach(([a,b,s]) => {
    const y = H - ((b*H + t*(30+s*90)) % H);
    if (!under(y)) return;
    g.beginPath(); g.arc(a*W + Math.sin(t*2+b*20)*8, y, 2+s*9, 0, 7); g.stroke();
  });
  $$('.cap', dive).forEach((el,i) => el.classList.toggle('on', i === (p < .3 ? 0 : p < .62 ? 1 : 2)));
  $('#depth').textContent = Math.round(clamp((p-.2)/.8)*100);
  requestAnimationFrame(drawSea);
}
new IntersectionObserver(([e]) => {
  const was = diving; diving = e.isIntersecting;
  if (diving && !was) requestAnimationFrame(drawSea);
}).observe(dive);

/* ---- かざり旗・クリックの波紋 ---- */
['quiz','cert'].forEach(id => {
  const d = document.createElement('div'); d.className = 'bunting';
  const colors = ['#e8434f','#fff','#007db0','#ffb400','#133c59'];
  d.innerHTML = Array.from({length:50}, (_,i) => `<b style="--c:${colors[i%5]};--d:${-i*.15}s"></b>`).join('');
  $('#'+id).prepend(d);
});
addEventListener('pointerdown', e => temp('ripple', `left:${e.clientX}px;top:${e.clientY}px`, 800));

/* ===== ハンバーガーメニュー（タブレット・スマホ） ===== */
(() => {
  const btn = document.getElementById('hmb'), hd = document.querySelector('header');
  if (!btn) return;
  const set = open => { hd.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'メニューをとじる' : 'メニューをひらく'); };
  btn.addEventListener('click', () => set(!hd.classList.contains('menu-open')));
  hd.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  document.addEventListener('click', e => { if (hd.classList.contains('menu-open') && !hd.contains(e.target)) set(false); });
})();

/* ===== スマホで2行になる見出し・テキストを1行に収める ===== */
(() => {
  const targets = ["body>main:nth-of-type(1)>section:nth-of-type(7)>div:nth-of-type(2)>h2:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(7)>div:nth-of-type(2)>h2:nth-of-type(1)>span:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(9)>div:nth-of-type(2)>p:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(9)>div:nth-of-type(2)>h2:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(9)>div:nth-of-type(2)>h2:nth-of-type(1)>span:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(10)>div:nth-of-type(1)>p:nth-of-type(3)", "body>main:nth-of-type(1)>section:nth-of-type(11)>div:nth-of-type(1)>p:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(12)>div:nth-of-type(2)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>h3:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(12)>div:nth-of-type(2)>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(1)>p:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(13)>div:nth-of-type(2)>p:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(13)>div:nth-of-type(2)>p:nth-of-type(2)", "body>main:nth-of-type(1)>section:nth-of-type(14)>div:nth-of-type(1)>div:nth-of-type(1)>h2:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(14)>div:nth-of-type(1)>div:nth-of-type(1)>p:nth-of-type(1)", "body>main:nth-of-type(1)>section:nth-of-type(14)>div:nth-of-type(1)>div:nth-of-type(1)>small:nth-of-type(1)"];
  const MIN = 10; // これより小さくはしない(px)
  const lines = el => {
    const r = document.createRange(), b = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim() || n.parentElement.closest('rt')) continue;
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width >= 1 && !b.some(t => Math.abs(t - q.bottom) < 6)) b.push(q.bottom);
    }
    return b.length;
  };
  const els = targets.map(s => document.querySelector(s)).filter(Boolean);
  function fit(){
    els.forEach(el => el.style.fontSize = '');
    if (innerWidth > 720) return;
    els.forEach(el => {
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (lines(el) > 1 && size > MIN) { size -= .5; el.style.fontSize = size + 'px'; }
    });
  }
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 150); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  fit();
})();
