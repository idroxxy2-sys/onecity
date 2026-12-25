'use strict';
(() => {
  const find = id => document.getElementById(id);
  const list = find('tracker');
  if (list) {
    const key = 'quenqq.guide.v1.' + list.dataset.guide;
    const boxes = Array.from(list.querySelectorAll('input[type=checkbox]'));
    const storage = find('storage-note');
    function temporary() {
      storage.textContent = 'Storage unavailable. Marks last only until reload.';
    }
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      boxes.forEach(box => { box.checked = saved.includes(box.id); });
    } catch { temporary(); }
    function update() {
      const checked = boxes.filter(box => box.checked);
      find('count').textContent = checked.length + ' of ' + boxes.length + ' marked';
      find('progress').value = checked.length;
      boxes.forEach(box => {
        const pin = find('pin-' + box.id);
        if (pin) pin.classList.toggle('done',box.checked);
      });
      try { localStorage.setItem(key, JSON.stringify(checked.map(box => box.id))); }
      catch { temporary(); }
    }
    list.addEventListener('change', update);
    find('clear-list').onclick = () => {
      if (!confirm('Clear the marks on this checklist only?')) return;
      boxes.forEach(box => { box.checked = false; });
      update();
    };
    update();
    for (const pin of list.querySelectorAll('[data-stop]')) {
      pin.onclick = () => {
        const target = find(pin.dataset.stop);
        const label = target.closest('label');
        find('directions').textContent = label.innerText;
        for (const other of list.querySelectorAll('[data-stop]')) other.setAttribute('aria-pressed', String(other === pin));
        const link = find('mark-stop');
        link.hidden = false;
        link.href = '#' + target.id;
      };
    }
  }

  if (find('diagnosis')) {
    for (const choice of document.querySelectorAll('[data-advice]')) {
      choice.onclick = () => {
        document.querySelectorAll('[data-advice]').forEach(b => b.setAttribute('aria-pressed', String(b === choice)));
        find('diagnosis').textContent = choice.dataset.advice;
      };
    }
  }

  if (find('portfolio')) {
    const form = find('portfolio');
    const dollars = amount => '$' + amount.toLocaleString('en-US');
    function compute() {
      if (!form.checkValidity()) {
        find('result').textContent = 'Enter whole dollar amounts and a collection rate from 1 to 100.';
        return;
      }
      const spendable = find('funds').valueAsNumber - find('buffer').valueAsNumber;
      const rate = find('rate').valueAsNumber / 100;
      let cost = 0, cap = 0;
      for (const asset of form.querySelectorAll('input:checked')) {
        cost += Number(asset.value);
        cap += asset.id === 'autos' ? Number(find('stage').value) : Number(asset.dataset.cap);
      }
      const pickup = Math.round(cap * rate);
      const gap = spendable - cost;
      find('result').textContent = !cost ? 'Choose at least one property.' :
        'Setup cost ' + dollars(cost) + ' · ' + (gap < 0 ? dollars(-gap) + ' short' : dollars(gap) + ' left above reserve') +
        '\nMaximum per round ' + dollars(cap) + ' · Planned collection ' + dollars(pickup) +
        '\nEstimated payback ' + Math.ceil(cost / pickup) + ' collection rounds';
    }
    form.oninput = compute;
    form.onsubmit = event => event.preventDefault();
    compute();
  }

  if (find('run-test')) {
    const button = find('run-test');
    const result = find('reading');
    const history = find('samples');
    let run = 0;
    function stop(message) {
      run++;
      button.textContent = 'Run 5-second test';
      result.textContent = message;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && button.dataset.busy) {
        delete button.dataset.busy;
        stop('Tab hidden. Start a new test with this page visible.');
      }
    });
    button.onclick = () => {
      if (button.dataset.busy) {
        delete button.dataset.busy;
        stop('Test stopped.');
        return;
      }
      const token = ++run;
      const samples = [];
      button.dataset.busy = 'yes';
      button.textContent = 'Stop test';
      result.textContent = 'Measuring for five seconds…';
      requestAnimationFrame(start => {
        let last = start;
        function tick(now) {
          if (token !== run) return;
          samples.push(now - last);
          last = now;
          if (now - start < 5000) return requestAnimationFrame(tick);
          delete button.dataset.busy;
          if (samples.length < 10) return stop('Too few samples. Retry in a visible tab.');
          samples.sort((a,b) => a-b);
          const p95 = samples[Math.ceil(samples.length * 0.95)-1];
          const hz = samples.length * 1000 / (now-start);
          const summary = hz.toFixed(1) + ' callbacks/s · p95 ' + p95.toFixed(1) + ' ms · ' +
            samples.filter(ms => ms > 50).length + ' gaps over 50 ms';
          const row = document.createElement('li');
          row.textContent = summary;
          history.append(row);
          stop('Test complete. Compare runs below.');
        }
        requestAnimationFrame(tick);
      });
    };
  }
})();
