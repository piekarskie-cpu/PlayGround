(() => {
  const canvas = document.getElementById('market');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const stalls = [
    { id: 'taco', name: 'Taco Stand', item: 'Crispy taco', emoji: '🌮', icon: '🌮', price: 12, color: '#d98252', x: 118, y: 145, side: 'left', stock: 7 },
    { id: 'noodle', name: 'Noodle Cart', item: 'Miso noodle bowl', emoji: '🍜', icon: '🍜', price: 14, color: '#e5b34d', x: 300, y: 128, side: 'left', stock: 6 },
    { id: 'bakery', name: 'Craft Bakery', item: 'Maple bun', emoji: '🥐', icon: '🥐', price: 9, color: '#bc7850', x: 660, y: 128, side: 'right', stock: 8 },
    { id: 'fruit', name: 'Fruit Stall', item: 'Berry cup', emoji: '🍓', icon: '🍓', price: 8, color: '#73a877', x: 842, y: 145, side: 'right', stock: 7 },
  ];
  const names = ['Mina', 'Theo', 'Jules', 'Avery', 'Sam', 'Riley', 'Nico', 'Jo', 'Kai', 'Remy', 'Iris', 'Lou'];
  const outfits = ['#d98564', '#668c91', '#d2a84f', '#8578a3', '#5c9877', '#cf7690', '#6f83aa'];
  const game = { active: false, elapsed: 0, cash: 0, reputation: 100, served: 0, missed: 0, customers: [], nextSpawn: 1.8, last: 0, sound: true, toastTimer: 0, nameIndex: 0 };
  let audio;

  function money(n) { return '$' + n.toFixed(2); }
  function beep(freq = 650, duration = .09, type = 'sine') {
    if (!game.sound) return;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(.055, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration); o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + duration); } catch (_) {}
  }
  function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(game.toastTimer); game.toastTimer = setTimeout(() => el.classList.remove('show'), 1900); }
  function updateStats() {
    $('cash').innerHTML = `${money(game.cash)} <em>CAD</em>`;
    const left = Math.max(0, Math.ceil(120 - game.elapsed));
    $('timer').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    $('rep').textContent = game.reputation;
    $('repBar').style.width = `${game.reputation}%`;
    $('guestCount').textContent = game.customers.filter(c => c.state !== 'gone').length;
    $('orderCount').textContent = game.customers.filter(c => c.state === 'waiting').length;
    $('repBar').style.background = game.reputation < 35 ? '#d87162' : game.reputation < 65 ? '#dfa258' : '#60a982';
  }
  function renderStalls() {
    $('stallStrip').innerHTML = stalls.map(s => {
      const level = Math.max(0, s.stock / 10 * 100), low = s.stock <= 3;
      return `<button class="stall-chip ${low ? 'low' : ''}" data-stall="${s.id}" title="Restock ${s.name} for $8"><span class="stall-emoji">${s.icon}</span><span class="stall-info"><b>${s.name}</b><span class="stock-line"><span class="stock-track"><i style="width:${level}%"></i></span><span class="stock-word">${s.stock} left</span></span></span></button>`;
    }).join('');
  }
  function renderOrders() {
    const waiting = game.customers.filter(c => c.state === 'waiting').sort((a, b) => a.patience - b.patience);
    if (!waiting.length) {
      $('orders').innerHTML = `<div class="empty-state"><div class="empty-bowl">⌁</div><b>${game.active ? 'Fresh faces incoming' : 'The hall is quiet'}</b><span>${game.active ? 'Your next guests are on their way.' : 'Open the market when you’re ready.'}</span></div>`;
      return;
    }
    $('orders').innerHTML = waiting.map(c => {
      const ratio = Math.max(0, c.patience / c.maxPatience), cls = ratio < .27 ? 'danger' : ratio < .55 ? 'warning' : '';
      return `<article class="order-card" data-id="${c.id}"><div class="order-head"><span class="avatar">${c.face}</span><span class="guest-name"><b>${c.name}</b><small>at ${c.stall.name}</small></span><span class="patience-number">${Math.ceil(c.patience)}s</span></div><div class="order-food"><span class="food-emoji">${c.stall.emoji}</span><span class="food-copy"><small>THEY'RE CRAVING</small><b>${c.stall.item}</b></span><span class="price">$${c.stall.price}</span></div><div class="patience-bg"><i class="${cls}" style="width:${ratio * 100}%"></i></div><button class="serve-button" data-serve="${c.id}">SERVE ${c.stall.item.toUpperCase()} <span>+$${c.stall.price}</span></button><button class="wrong-button" data-wrong="${c.id}">Serve the wrong item</button></article>`;
    }).join('');
  }

  function poly(points, fill, stroke, width = 1) {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]); for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function text(str, x, y, size, color, font = '10px monospace', align = 'center') { ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(str, x, y); }
  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#d6e8d9'); g.addColorStop(.42, '#c2dbc9'); g.addColorStop(1, '#a7cbb9'); rect(0, 0, 960, 520, g);
    // warm timber backdrop and windows
    rect(0, 0, 960, 75, '#b97853'); rect(0, 68, 960, 8, '#955d45');
    for (let i = 0; i < 10; i++) { rect(i * 105 + 9, 0, 2, 72, '#c98c62'); }
    for (const x of [386, 453, 520]) { rect(x, 15, 50, 42, '#f4e3b8'); rect(x + 4, 19, 42, 34, '#bddbd2'); rect(x + 23, 19, 3, 34, '#f4e3b8'); rect(x + 4, 35, 42, 3, '#f4e3b8'); }
    // painted mural, sign and hanging pennants
    rect(38, 17, 160, 37, '#f1d899'); rect(42, 21, 152, 29, '#f5e7bd'); text('CROSSWALK', 118, 32, 13, '#3f5d4b', 'bold 13px monospace'); text('MARKET HALL', 118, 44, 7, '#aa7950', '8px monospace');
    for (let i = 0; i < 9; i++) { const x = 245 + i * 58; poly([[x, 0], [x + 29, 0], [x + 14, 22]], i % 2 ? '#f0ce84' : '#f8ead0'); }
    // tiled floor
    poly([[0, 76], [960, 76], [960, 520], [0, 520]], '#b6d2c0');
    for (let y = 90; y < 520; y += 38) { for (let x = (Math.floor(y / 38) % 2) * 29 - 30; x < 960; x += 58) { poly([[x, y], [x + 29, y - 19], [x + 58, y], [x + 29, y + 19]], null, '#a7c8b5', 1); } }
    // central aisle rug in perspective
    poly([[389, 77], [571, 77], [730, 520], [230, 520]], '#e8dcb9');
    poly([[399, 80], [561, 80], [703, 520], [257, 520]], '#eee4ca');
    for (let y = 110; y < 510; y += 54) { const t = (y - 80) / 440; const half = 82 + 140 * t; rect(480 - half, y, 4, 9, '#d8ca9f'); rect(480 + half - 4, y, 4, 9, '#d8ca9f'); }
    // planter corners
    drawPlanter(30, 430); drawPlanter(900, 430);
    // entrance mat
    poly([[390, 461], [570, 461], [591, 518], [369, 518]], '#608a72');
    text('WELCOME', 480, 490, 10, '#f8e9be', 'bold 10px monospace');
  }
  function drawPlanter(x, y) {
    poly([[x, y], [x + 30, y - 12], [x + 61, y], [x + 31, y + 14]], '#9a704c');
    rect(x + 9, y - 10, 43, 16, '#6d9a69');
    for (let i = 0; i < 5; i++) { const xx = x + 12 + i * 8; rect(xx, y - 17 - (i % 3) * 4, 8, 11, i % 2 ? '#628e62' : '#78a873'); rect(xx + 2, y - 20 - (i % 3) * 4, 3, 4, '#a4bf7c'); }
  }
  function drawStall(s) {
    const x = s.x, y = s.y, left = s.side === 'left';
    // shadow and counter floor footprint
    poly([[x - 85, y + 93], [x + 78, y + 93], [x + 105, y + 105], [x - 59, y + 105]], '#779f88');
    // backboard and awning
    rect(x - 70, y - 51, 140, 47, '#f5e7c7'); rect(x - 67, y - 48, 134, 41, s.color);
    for (let i = 0; i < 7; i++) { rect(x - 67 + i * 19, y - 48, 10, 41, i % 2 ? '#f5dfb3' : s.color); }
    rect(x - 72, y - 8, 144, 9, '#765541');
    // little stall sign
    rect(x - 55, y - 67, 110, 17, '#f6edda'); rect(x - 52, y - 64, 104, 11, '#fff9e9'); text(s.name.toUpperCase(), x, y - 58, 8, '#405b4d', 'bold 8px monospace');
    // counter front in iso planes
    poly([[x - 80, y + 5], [x, y + 18], [x + 80, y + 5], [x + 80, y + 63], [x, y + 77], [x - 80, y + 63]], '#a66e4c', '#80533e', 2);
    poly([[x - 80, y + 5], [x, y + 18], [x + 80, y + 5], [x, y - 9]], '#e5b978', '#98714c', 2);
    // counter details / food items
    rect(x - 38, y + 25, 28, 17, '#648d70'); rect(x - 34, y + 20, 20, 7, '#8eae77');
    rect(x + 4, y + 26, 34, 15, '#f0d7a4');
    text(s.emoji, x + 18, y + 31, 16, '#fff', '16px sans-serif');
    // cute cash register
    rect(x + 48, y + 21, 19, 17, '#496d5f'); rect(x + 51, y + 24, 13, 5, '#b8d7b1'); rect(x + 53, y + 33, 3, 2, '#f0d991');
    // menu badge
    rect(x - 70, y + 81, 140, 15, '#f4eddd'); text(`${s.emoji}  ${s.stock === 0 ? 'SOLD OUT' : s.item.toUpperCase()}`, x, y + 89, 8, s.stock === 0 ? '#b4564c' : '#526b59', 'bold 8px monospace');
    if (s.stock <= 2 && s.stock > 0) { rect(x - 39, y + 101, 78, 13, '#fae7c8'); text('LOW STOCK!', x, y + 107, 8, '#ae7040', 'bold 8px monospace'); }
  }
  function drawCustomer(c) {
    if (c.state === 'gone') return;
    let x = c.x, y = c.y;
    if (c.state === 'waiting') { x = c.stall.x + (c.stall.side === 'left' ? 0 : 0); y = c.stall.y + 113 + c.lineIndex * 19; }
    const walkBob = c.state === 'walking' ? Math.sin(performance.now() / 100 + c.id) * 2 : 0;
    y += walkBob;
    // shadow, legs, body, head, hair and tiny bag
    poly([[x - 10, y + 11], [x, y + 6], [x + 11, y + 11], [x, y + 16]], '#81a78e');
    rect(x - 5, y + 1, 4, 9, '#514f4a'); rect(x + 1, y + 1, 4, 9, '#514f4a');
    rect(x - 8, y - 13, 16, 16, c.coat); rect(x - 11, y - 10, 3, 8, c.coat); rect(x + 8, y - 10, 3, 8, c.coat);
    rect(x - 6, y - 25, 12, 12, '#e8b88b'); rect(x - 7, y - 28, 14, 6, c.hair); rect(x - 8, y - 24, 3, 6, c.hair);
    rect(x - 3, y - 20, 2, 2, '#435148'); rect(x + 3, y - 20, 2, 2, '#435148');
    if (c.state === 'waiting') { rect(x + 9, y - 10, 4, 10, c.bag); }
    if (c.state === 'waiting' && c.patience < 9) { text('!', x + 14, y - 32, 13, '#c96959', 'bold 13px monospace'); }
  }
  function draw() {
    ctx.clearRect(0, 0, 960, 520); drawBackground();
    stalls.forEach(drawStall);
    // queue marks at each counter
    stalls.forEach(s => { ctx.setLineDash([3, 4]); ctx.strokeStyle = '#739a7e70'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y + 110); ctx.lineTo(s.x, s.y + 163); ctx.stroke(); ctx.setLineDash([]); });
    game.customers.forEach(drawCustomer);
    // small decorative lamps
    for (const x of [48, 910]) { rect(x, 76, 3, 54, '#85644b'); rect(x - 8, 124, 19, 9, '#dfb66e'); rect(x - 5, 116, 13, 9, '#f4d786'); }
    if (!game.active && game.elapsed === 0) { rect(0, 0, 960, 520, '#183e3020'); }
  }
  function chooseStall() {
    const counts = stalls.map(s => ({ s, n: game.customers.filter(c => c.state !== 'gone' && c.stall === s).length }));
    const available = counts.filter(x => x.s.stock > 0).sort((a, b) => a.n - b.n);
    if (!available.length) return stalls[Math.floor(Math.random() * stalls.length)];
    const min = available[0].n, options = available.filter(x => x.n <= min + 1);
    return options[Math.floor(Math.random() * options.length)].s;
  }
  function spawnCustomer() {
    const stall = chooseStall(), n = game.nameIndex++;
    const c = { id: Date.now() + Math.random(), name: names[n % names.length], face: ['👩🏻', '👨🏽', '🧑🏻', '👩🏾', '👨🏻', '🧑🏽'][n % 6], coat: outfits[n % outfits.length], hair: ['#483c35', '#302e32', '#694633', '#b87148'][n % 4], bag: ['#d4ad67', '#a7bc8b', '#c07b68'][n % 3], stall, x: 480 + (Math.random() * 28 - 14), y: 485, state: 'walking', patience: 35 + Math.random() * 8, maxPatience: 41, lineIndex: game.customers.filter(x => x.state === 'waiting' && x.stall === stall).length };
    game.customers.push(c);
  }
  function serve(id, wrong = false) {
    const c = game.customers.find(x => String(x.id) === String(id) && x.state === 'waiting'); if (!c) return;
    if (wrong) { c.state = 'gone'; game.reputation = Math.max(0, game.reputation - 12); game.missed++; beep(180, .2, 'sawtooth'); toast(`${c.name} got the wrong order. Reputation −12`); }
    else if (c.stall.stock <= 0) { toast(`${c.stall.name} is sold out — restock first!`); beep(230, .11); return; }
    else { c.stall.stock--; c.state = 'gone'; game.cash += c.stall.price; game.served++; game.reputation = Math.min(100, game.reputation + 1); beep(780, .1); setTimeout(() => beep(1020, .13), 70); toast(`${c.name} loved it! +${money(c.stall.price)} CAD`); }
    refresh();
  }
  function miss(c) { c.state = 'gone'; game.reputation = Math.max(0, game.reputation - 10); game.missed++; beep(240, .16, 'triangle'); toast(`${c.name} ran out of patience. Reputation −10`); }
  function refresh() { updateStats(); renderStalls(); renderOrders(); draw(); }
  function finish() {
    game.active = false; $('endCash').textContent = money(game.cash) + ' CAD'; $('endServed').textContent = game.served; $('endRep').textContent = `${game.reputation} / 100`;
    $('endTitle').textContent = game.reputation >= 75 ? 'What a rush!' : game.reputation >= 40 ? 'A day to remember.' : 'A tough lunch rush.';
    $('endMessage').textContent = game.served ? `${game.served} happy plates left your counters today.` : 'The neighbourhood was hungry. There is always tomorrow.';
    $('reviewQuote').textContent = game.reputation >= 75 ? '“Best lunch spot on the block. I’ll be back!”' : game.reputation >= 40 ? '“Good food, a little wait. Worth it.”' : '“Maybe I’ll try again another day…”';
    $('endOverlay').classList.remove('hidden'); refresh();
  }
  function start() {
    game.active = true; game.elapsed = 0; game.cash = 0; game.reputation = 100; game.served = 0; game.missed = 0; game.customers = []; game.nextSpawn = .9; game.last = performance.now(); game.nameIndex = 0;
    stalls.forEach(s => s.stock = 7); stalls[1].stock = 6; stalls[2].stock = 8; renderStalls(); renderOrders(); updateStats();
    $('introOverlay').classList.add('hidden'); $('endOverlay').classList.add('hidden'); beep(520, .1);
  }
  function frame(now) {
    const dt = game.active ? Math.min((now - game.last) / 1000, .08) : 0; game.last = now;
    if (game.active) {
      game.elapsed += dt; game.nextSpawn -= dt;
      if (game.nextSpawn <= 0) { if (game.customers.filter(c => c.state !== 'gone').length < 7) spawnCustomer(); game.nextSpawn = 3.8 + Math.random() * 1.3; }
      for (const c of game.customers) {
        if (c.state === 'walking') {
          const tx = c.stall.x, ty = c.stall.y + 112;
          const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), step = 86 * dt;
          if (d <= step + 2) { c.x = tx; c.y = ty; c.state = 'waiting'; c.patience = 35 + Math.random() * 8; c.maxPatience = c.patience; }
          else { c.x += dx / d * step; c.y += dy / d * step; }
        } else if (c.state === 'waiting') { c.patience -= dt; if (c.patience <= 0) miss(c); }
      }
      if (game.elapsed >= 120) { finish(); }
      if (Math.floor(game.elapsed * 2) !== Math.floor((game.elapsed - dt) * 2)) { updateStats(); renderOrders(); }
      // remove gone customers after a short visual beat
      for (const c of game.customers) if (c.state === 'gone' && !c.goneAt) c.goneAt = now;
      game.customers = game.customers.filter(c => c.state !== 'gone' || now - c.goneAt < 400);
    }
    draw(); requestAnimationFrame(frame);
  }
  $('startButton').addEventListener('click', start);
  $('restartButton').addEventListener('click', start);
  $('soundToggle').addEventListener('click', () => { game.sound = !game.sound; $('soundToggle').innerHTML = `${game.sound ? '♫' : '♪'} <span>Sound ${game.sound ? 'on' : 'off'}</span>`; if (game.sound) beep(); });
  $('orders').addEventListener('click', e => { const wrong = e.target.closest('[data-wrong]'); if (wrong) { serve(wrong.dataset.wrong, true); return; } const button = e.target.closest('[data-serve]'); if (button) serve(button.dataset.serve); });
  $('stallStrip').addEventListener('click', e => { const button = e.target.closest('[data-stall]'); if (!button || !game.active) return; const stall = stalls.find(s => s.id === button.dataset.stall); if (stall.stock >= 10) { toast(`${stall.name} is already stocked up!`); return; } if (game.cash < 8) { toast('You need $8.00 CAD to restock.'); beep(220, .1); return; } game.cash -= 8; stall.stock = Math.min(10, stall.stock + 5); beep(480, .1); toast(`${stall.name} restocked · −$8.00 CAD`); refresh(); });
  canvas.addEventListener('click', e => { if (!game.active) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * 960 / r.width, y = (e.clientY - r.top) * 520 / r.height; const s = stalls.find(s => x > s.x - 83 && x < s.x + 83 && y > s.y - 68 && y < s.y + 112); if (s) { const chip = document.querySelector(`[data-stall="${s.id}"]`); if (chip) chip.click(); } });
  renderStalls(); renderOrders(); updateStats(); draw(); requestAnimationFrame(frame);
})();
