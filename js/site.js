'use strict';
const byId = id => document.getElementById(id);

if (byId('speed')) {
  const calculate = () => {
    const mbps = byId('speed').valueAsNumber;
    const seconds = Math.ceil(142980988 * 8 / (mbps * 1000000));
    byId('time').textContent = byId('speed').validity.valid && mbps > 0
      ? 'Ideal transfer time: ' + Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' sec'
      : 'Enter a speed between 0.1 and 10000 Mbps.';
  };
  byId('speed').oninput = calculate;
  calculate();
}

if (byId('storage')) byId('storage').onclick = async () => {
  const result = byId('report');
  try {
    const {usage,quota} = await navigator.storage.estimate();
    const persisted = await navigator.storage.persisted?.();
    const size = n => Number.isFinite(n) ? (n / 1e6).toFixed(1) + ' MB' : 'Unknown';
    result.textContent = 'Site usage: ' + size(usage) + '\nEstimated quota: ' + size(quota) +
      '\nStorage mode: ' + (persisted === undefined ? 'Unknown' : persisted ? 'Persistent' : 'Best effort');
  } catch {
    result.textContent = 'Storage estimates are unavailable here. Check site data in your browser settings.';
  }
};

if (byId('pad')) {
  const button = byId('pad');
  const result = byId('signals');
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    button.textContent = 'Start controller test';
    result.textContent = 'Test stopped.';
  }
  function sample() {
    try {
      const pad = Array.from(navigator.getGamepads()).find(p => p?.connected);
      if (!pad) {
        result.textContent = 'Waiting for a controller. Press a face button with this tab active.';
        return;
      }
      const down = pad.buttons.flatMap((b,i) => b.pressed ? [i] : []);
      const axes = pad.axes.map((x,i) => i + ' = ' + x.toFixed(2));
      const text = 'Mapping: ' + (pad.mapping || 'Unspecified') + '\nPressed: ' +
        (down.join(', ') || 'None') + '\nAxes: ' + (axes.join(' / ') || 'None');
      if (result.textContent !== text) result.textContent = text;
    } catch {
      stop();
      result.textContent = 'Gamepad access unavailable. Try an HTTPS tab in a supported browser.';
    }
  }
  button.onclick = () => {
    if (timer) return stop();
    button.textContent = 'Stop test';
    timer = setInterval(sample,100);
    sample();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

if (byId('app-iframe')) {
  const frame = byId('app-iframe');
  const player = frame.parentElement;
  const toggle = byId('fullscreen-btn');
  function expand(on) {
    player.classList.toggle('expanded', on);
    toggle.textContent = on ? 'Exit expanded view' : 'Fullscreen';
    if (on) frame.focus();
    else toggle.focus();
  }
  function escape(event) {
    if (event.key === 'Escape' && player.classList.contains('expanded')) expand(false);
  }
  document.addEventListener('keydown',escape);
  function bindFrame() { frame.contentDocument?.addEventListener('keydown',escape); }
  frame.addEventListener('load',bindFrame);
  bindFrame();
  toggle.onclick = async () => {
    if (player.classList.contains('expanded')) return expand(false);
    try {
      if (!document.fullscreenEnabled) return expand(true);
      await frame.requestFullscreen();
      frame.focus();
    } catch { expand(true); }
  };
  byId('share-btn').onclick = async () => {
    try {
      if (navigator.share) return await navigator.share({title:document.title,url:location.href});
      await navigator.clipboard.writeText(location.href);
      byId('share-status').textContent = 'Link copied';
    } catch (e) {
      if (e.name !== 'AbortError') byId('share-status').textContent = 'Copy the address from your browser.';
    }
  };
}

if (byId('lookup')) {
  const input = byId('lookup');
  input.oninput = () => {
    const query = input.value.trim().toUpperCase();
    const weather = ['ALOVELYDAY','APLEASANTDAY','ABITDRIEG','CANTSEEATHING','CATSANDDOGS'];
    const matches = [...document.querySelectorAll('[data-code]')].filter(el =>
      el.dataset.code.startsWith(query) || el.cells[1].textContent.toUpperCase().includes(query) ||
      ('WEATHER'.startsWith(query) && weather.includes(el.dataset.code)));
    byId('matches').textContent = !query ? '' : matches.map(el => Array.from(el.cells, cell => cell.textContent).join(' — ')).join('\n') || 'No matching code in this list.';
  };
}

if (byId('draft')) byId('draft').onsubmit = event => {
  event.preventDefault();
  location.href = 'mailto:texasroadhousenutrition@gmail.com?subject=OneCity%20feedback&body=' + encodeURIComponent(byId('message').value);
};

if (byId('cash')) {
  const cash = byId('cash');
  const reserve = byId('reserve');
  const businesses = Array.from(document.querySelectorAll('article tbody tr'), row => ({
    name: row.cells[0].textContent,
    cost: Number(row.cells[1].textContent.replace(/[$,]/g, ''))
  }));
  function budget() {
    if (!cash.validity.valid || !reserve.validity.valid) {
      byId('budget').textContent = 'Use whole dollar amounts of zero or more.';
      return;
    }
    const spend = cash.valueAsNumber - reserve.valueAsNumber;
    const options = businesses.filter(b => b.cost <= spend).map(b => b.name);
    byId('budget').textContent = options.length
      ? 'You could buy one of these: ' + options.join(', ') + '.'
      : 'Earn $' + (Math.min(...businesses.map(b => b.cost)) - spend).toLocaleString('en-US') + ' more to afford the cheapest business and keep your reserve.';
  }
  cash.oninput = reserve.oninput = budget;
  budget();
}
