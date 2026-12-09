(() => {
  const menu = [
    { id: 'food', label: 'Burger', item: 'Burger', emoji: '🍔', color: '#f1b08a' },
    { id: 'coffee', label: 'Coffee', item: 'Coffee', emoji: '☕', color: '#c9a983' },
    { id: 'produce', label: 'Produce', item: 'Fresh fruit', emoji: '🥕', color: '#c0d49a' },
    { id: 'gifts', label: 'Souvenirs', item: 'Souvenir', emoji: '🎁', color: '#d1b9d1' }
  ];
  const names = ['Milo', 'Poppy', 'Jules', 'Sunny', 'Remy', 'Cleo', 'Kit', 'Luca', 'Daisy', 'Ari', 'Frankie', 'Mina', 'Rory', 'Bea'];
  const faces = ['👩🏽', '👨🏻', '👩🏼', '🧑🏾', '👨🏼', '👩🏾', '🧒🏻', '🧑🏼', '👩🏻', '👨🏽', '🧑🏻', '👩🏿'];
  const $ = (id) => document.getElementById(id);
  const els = {
    time: $('timeValue'), cash: $('cashValue'), score: $('scoreValue'), vibe: $('vibeLabel'), vibeFill: $('vibeFill'),
    status: $('statusText'), layer: $('customerLayer'), list: $('guestList'), count: $('queueCount'), toast: $('boardToast'),
    trashLayer: $('trashLayer'), clearTrash: $('clearTrashButton'), trashReward: $('trashReward'), overlay: $('startOverlay'), end: $('endOverlay')
  };
  let state;
  let gameTimer = null;
  let spawnTimer = null;
  let trashTimer = null;
  let soundOn = true;
  let audio;
  let toastTimer;

  function sound(freq = 560, duration = .09, type = 'sine', volume = .035) {
    if (!soundOn) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const osc = audio.createOscillator(); const gain = audio.createGain();
      osc.type = type; osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
      osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
    } catch (_) { /* Sound is optional. */ }
  }
  function chirp(happy = true) { sound(happy ? 660 : 190, .11, happy ? 'sine' : 'triangle'); if (happy) setTimeout(() => sound(880, .12, 'sine', .025), 75); }
  function money(n) { return `$${n}`; }
  function stallBy(id) { return menu.find(s => s.id === id); }
  function toast(text, good = true) {
    els.toast.textContent = text; els.toast.style.background = good ? '#204838' : '#9d4f3d';
    els.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1150);
  }
  function init() {
    clearInterval(gameTimer); clearTimeout(spawnTimer); clearTimeout(trashTimer);
    state = { running: false, over: false, time: 90, cash: 25, score: 0, served: 0, lost: 0, vibe: 82, customers: [], selected: null, stock: { food: 6, coffee: 6, produce: 6, gifts: 6 }, levels: { food: 0, coffee: 0, produce: 0, gifts: 0 }, trash: null, nextId: 1, lastName: '', roundStart: 0 };
    els.overlay.classList.remove('hidden'); els.end.classList.add('hidden'); els.status.textContent = 'MARKET OPEN';
    render();
  }
  function startRound() {
    if (state.running) return;
    state.running = true; state.roundStart = Date.now(); els.overlay.classList.add('hidden');
    chirp(true); toast('Doors are open! Here they come…');
    gameTimer = setInterval(tick, 250);
    scheduleSpawn(900);
    scheduleTrash(12500);
    setTimeout(() => { if (state.running && state.customers.length < 2) arrive(); }, 900);
  }
  function scheduleSpawn(delay) { clearTimeout(spawnTimer); if (state.running) spawnTimer = setTimeout(() => { arrive(); scheduleSpawn(Math.max(1250, 3300 - (90 - state.time) * 21) + Math.random() * 1100); }, delay); }
  function scheduleTrash(delay) { clearTimeout(trashTimer); if (state.running) trashTimer = setTimeout(() => { if (!state.trash) { state.trash = { x: 34 + Math.random() * 32, y: 33 + Math.random() * 32 }; renderTrash(); toast('Uh-oh, litter in the aisle!', false); sound(260, .16, 'triangle'); } scheduleTrash(15500 + Math.random() * 5000); }, delay); }
  function arrive() {
    if (!state.running || state.customers.length >= 5) return;
    const stall = menu[Math.floor(Math.random() * menu.length)];
    let name = names[Math.floor(Math.random() * names.length)];
    if (name === state.lastName) name = names[(names.indexOf(name) + 1) % names.length];
    state.lastName = name;
    const guest = { id: state.nextId++, name, face: faces[Math.floor(Math.random() * faces.length)], stall: stall.id, patience: 45 + Math.random() * 15, maxPatience: 60, born: Date.now() };
    state.customers.push(guest);
    if (!state.selected) state.selected = guest.id;
    sound(500, .055, 'sine', .018); render();
  }
  function tick() {
    if (!state.running) return;
    state.time = Math.max(0, state.time - .25);
    let penalty = state.customers.length > 3 ? .28 : state.customers.length > 1 ? .13 : 0;
    if (state.trash) penalty += .12;
    state.vibe = Math.max(0, state.vibe - penalty);
    for (const guest of [...state.customers]) {
      guest.patience -= .25 * (state.customers.length > 3 ? 1.25 : 1);
      if (guest.patience <= 0) walkout(guest);
    }
    if (state.time <= 0) { state.time = 0; finish(); }
    if (Math.round(state.time * 4) % 2 === 0) render();
  }
  function walkout(guest) {
    removeGuest(guest); state.cash = Math.max(0, state.cash - 5); state.score = Math.max(0, state.score - 8); state.vibe = Math.max(0, state.vibe - 12); state.lost++;
    toast(`${guest.name} ran out of patience! −$5`, false); sound(165, .16, 'triangle', .05);
  }
  function removeGuest(guest) {
    state.customers = state.customers.filter(c => c.id !== guest.id);
    if (state.selected === guest.id) state.selected = state.customers[0]?.id ?? null;
  }
  function getSelected() { return state.customers.find(c => c.id === state.selected) || [...state.customers].sort((a, b) => a.patience - b.patience)[0]; }
  function serve(stallId) {
    if (!state.running) return;
    const guest = getSelected();
    if (!guest) { toast('No guests to serve just yet!'); return; }
    if (!state.stock[stallId]) { toast(`The ${stallBy(stallId).label} stall is out! Restock it.`, false); sound(180, .1, 'triangle'); return; }
    state.stock[stallId]--;
    if (guest.stall === stallId) {
      const bonus = Math.max(0, Math.floor(guest.patience / 15));
      const earned = 10 + state.levels[stallId] * 4;
      state.cash += earned; state.score += 10 + bonus; state.served++; state.vibe = Math.min(100, state.vibe + 5);
      removeGuest(guest); toast(`Lovely! +$${earned}  +${10 + bonus} pts`); chirp(true);
    } else {
      state.cash = Math.max(0, state.cash - 5); state.score = Math.max(0, state.score - 12); state.vibe = Math.max(0, state.vibe - 8);
      guest.patience = Math.max(0, guest.patience - 12);
      toast(`Oops, wrong order! −$5  −12 pts`, false); sound(190, .15, 'triangle', .045);
      if (guest.patience <= 0) walkout(guest);
    }
    render();
  }
  function restock() {
    if (!state.running) return;
    const id = $('restockSelect').value;
    if (state.cash < 8) { toast('Need $8 to restock — serve a guest first!', false); return; }
    if (state.stock[id] >= 10) { toast(`${stallBy(id).label} is already stocked!`); return; }
    state.cash -= 8; state.stock[id] = Math.min(10, state.stock[id] + 4); toast(`${stallBy(id).label} restocked!`); sound(440, .1, 'sine'); render();
  }
  function upgrade() {
    if (!state.running) return;
    const id = $('upgradeSelect').value;
    if (state.cash < 18) { toast('Need $18 for an upgrade — keep serving!', false); return; }
    if (state.levels[id] >= 3) { toast('That stall is fully upgraded!'); return; }
    state.cash -= 18; state.levels[id]++; state.score += 5; toast(`${stallBy(id).label} upgraded! +$4 per sale`); sound(720, .13); render();
  }
  function clearTrash() {
    if (!state.running || !state.trash) { if (state.running) toast('The aisle is spotless!'); return; }
    state.trash = null; state.score += 5; state.vibe = Math.min(100, state.vibe + 5); renderTrash(); toast('Aisle sparkling! +5 pts'); sound(550, .1); render();
  }
  function positionFor(guest) {
    const index = state.customers.indexOf(guest);
    const mobile = window.innerWidth <= 760;
    const col = index % 3, row = Math.floor(index / 3);
    return mobile ? { x: 43 + col * 7, y: 32 + row * 8 } : { x: 43 + col * 7, y: 32 + row * 9 };
  }
  function render() {
    if (!state) return;
    els.time.textContent = `${String(Math.floor(state.time / 60)).padStart(2, '0')}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`;
    els.cash.textContent = money(state.cash); els.score.textContent = state.score;
    els.vibeFill.style.width = `${state.vibe}%`;
    els.vibeFill.style.background = state.vibe < 30 ? 'linear-gradient(90deg,#d66d52,#e49f58)' : state.vibe < 60 ? 'linear-gradient(90deg,#e1b45c,#e1cf70)' : 'linear-gradient(90deg,#8ebf72,#d8bb67)';
    els.vibe.textContent = state.vibe > 70 ? 'Looking good' : state.vibe > 40 ? 'A little busy' : state.vibe > 15 ? 'Getting hectic!' : 'Help the hall!';
    els.count.textContent = state.customers.length;
    document.querySelectorAll('[data-stock]').forEach(node => { const id = node.dataset.stock; node.textContent = state.stock[id]; node.parentElement.style.color = state.stock[id] <= 1 ? '#ca5544' : ''; });
    document.querySelectorAll('.stall-action').forEach(button => { const id = button.dataset.action; button.disabled = !state.stock[id] || !state.running; button.classList.toggle('empty-stock', !state.stock[id]); });
    renderGuests(); renderTrash();
    $('restockButton').disabled = !state.running; $('upgradeButton').disabled = !state.running;
    $('mobileServe').disabled = !state.running; $('mobileRestock').disabled = !state.running;
    $('trashReward').textContent = state.trash ? '+5 pts!' : '+5 pts';
    els.clearTrash.classList.toggle('has-trash', Boolean(state.trash));
  }
  function renderGuests() {
    els.layer.innerHTML = '';
    for (const guest of state.customers) {
      const stall = stallBy(guest.stall); const pos = positionFor(guest); const ratio = Math.max(0, guest.patience / guest.maxPatience);
      const node = document.createElement('button'); node.type = 'button'; node.className = 'guest-token' + (state.selected === guest.id ? ' selected' : '') + (ratio < .25 ? ' critical' : ratio < .5 ? ' warning' : '');
      node.style.left = `${pos.x}%`; node.style.top = `${pos.y}%`; node.setAttribute('aria-label', `${guest.name} wants ${stall.item}, ${Math.ceil(guest.patience)} seconds patience`);
      node.innerHTML = `<span class="guest-avatar" style="background:${stall.color}">${guest.face}</span><span class="guest-name">${guest.name}</span><span class="guest-order">${stall.emoji} ${stall.item}</span><span class="patience-wrap"><i class="patience-bar" style="width:${ratio * 100}%"></i></span>`;
      node.addEventListener('click', () => { state.selected = guest.id; renderGuests(); renderList(); sound(430, .045, 'sine', .015); });
      els.layer.appendChild(node);
    }
    renderList();
  }
  function renderList() {
    if (!state.customers.length) { els.list.innerHTML = '<div class="empty-queue"><span>☀</span><strong>All quiet for now</strong><small>Customers will pop in soon!</small></div>'; return; }
    const sorted = [...state.customers].sort((a, b) => a.patience - b.patience);
    els.list.innerHTML = '';
    for (const guest of sorted) {
      const stall = stallBy(guest.stall); const ratio = guest.patience / guest.maxPatience;
      const row = document.createElement('button'); row.type = 'button'; row.className = 'guest-row' + (state.selected === guest.id ? ' selected' : '') + (ratio < .25 ? ' critical' : '');
      row.innerHTML = `<span class="row-avatar">${guest.face}</span><span class="row-main"><strong>${guest.name}</strong><small>Wants ${stall.emoji} ${stall.item}</small></span><span class="row-time">${Math.ceil(guest.patience)}s</span>`;
      row.addEventListener('click', () => { state.selected = guest.id; renderGuests(); }); els.list.appendChild(row);
    }
  }
  function renderTrash() {
    els.trashLayer.innerHTML = '';
    if (!state?.trash) return;
    const btn = document.createElement('button'); btn.className = 'trash-token'; btn.style.left = `${state.trash.x}%`; btn.style.top = `${state.trash.y}%`; btn.setAttribute('aria-label', 'Clear litter'); btn.textContent = '🧻'; btn.addEventListener('click', clearTrash); els.trashLayer.appendChild(btn);
  }
  function finish() {
    state.running = false; state.over = true; clearInterval(gameTimer); clearTimeout(spawnTimer); clearTimeout(trashTimer);
    els.status.textContent = 'MARKET CLOSED';
    $('finalCash').textContent = money(state.cash); $('finalScore').textContent = state.score; $('finalServed').textContent = state.served;
    const title = state.score >= 160 ? 'You ran the show!' : state.score >= 80 ? 'What a lovely rush.' : 'The first rush is tough!';
    $('endTitle').textContent = title;
    $('endCopy').textContent = state.score >= 160 ? `A beautiful market, ${state.served} happy guests, and a hall full of heart.` : `${state.served} happy guests served. Ready to give the market another go?`;
    $('endEmoji').textContent = state.score >= 160 ? '🏆' : '✦';
    els.end.classList.remove('hidden'); sound(790, .25, 'sine', .04); render();
  }
  document.querySelectorAll('.stall-action').forEach(button => button.addEventListener('click', () => serve(button.dataset.action)));
  $('startButton').addEventListener('click', startRound);
  $('restartButton').addEventListener('click', () => { init(); startRound(); });
  $('restockButton').addEventListener('click', restock);
  $('upgradeButton').addEventListener('click', upgrade);
  $('clearTrashButton').addEventListener('click', clearTrash);
  $('mobileServe').addEventListener('click', () => { const guest = getSelected(); if (guest) serve(guest.stall); else toast('No guests to serve just yet!'); });
  $('mobileRestock').addEventListener('click', restock);
  $('soundToggle').addEventListener('click', () => { soundOn = !soundOn; $('soundToggle').innerHTML = `${soundOn ? '♫' : '♩'} <span>Sound ${soundOn ? 'on' : 'off'}</span>`; if (soundOn) sound(600, .1); });
  window.addEventListener('resize', () => { if (state?.running) renderGuests(); });
  init();
})();
