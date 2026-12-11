/* QuoteKit UI. All arithmetic lives in logic.js. */
(function () {
  const { computeTotals, parseCsv, toCents, fromCents, formatMoney, lineAmountCents } = window.QuoteKitLogic;

  const state = {
    meta: { business: '', client: '', quote: 'Q-001', date: new Date().toISOString().slice(0, 10),
            currency: 'USD', taxPercent: 0, discountPercent: 0, notes: '' },
    lines: [],
  };

  const $ = (id) => document.getElementById(id);
  const money = (cents) => formatMoney(cents, state.meta.currency);

  function bindMeta() {
    for (const key of ['business', 'client', 'quote', 'date']) {
      const input = $('meta-' + key);
      input.value = state.meta[key];
      input.addEventListener('input', () => { state.meta[key] = input.value; render(); });
    }
    $('meta-currency').value = state.meta.currency;
    $('meta-currency').addEventListener('change', (event) => {
      state.meta.currency = event.target.value; render();
    });
    for (const key of ['taxPercent', 'discountPercent']) {
      const input = $('meta-' + key);
      input.value = state.meta[key];
      input.addEventListener('input', () => {
        state.meta[key] = Number(input.value) || 0; render();
      });
    }
    const notes = $('meta-notes');
    notes.value = state.meta.notes;
    notes.addEventListener('input', () => { state.meta.notes = notes.value; });
  }

  function renderLines() {
    const body = $('lines');
    body.innerHTML = '';
    if (!state.lines.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">No items yet — add a row or import a CSV.</td></tr>';
    }
    state.lines.forEach((line, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input aria-label="Description" value="${escapeAttr(line.description)}"></td>
        <td class="num"><input aria-label="Quantity" type="number" min="0" step="0.25" value="${line.quantity}" style="width:90px;text-align:right"></td>
        <td class="num"><input aria-label="Rate" type="number" min="0" step="0.01" value="${line.rate}" style="width:110px;text-align:right"></td>
        <td class="amount">—</td>
        <td class="num"><button class="remove no-print" aria-label="Remove row">×</button></td>`;
      const [desc, qty, rate] = tr.querySelectorAll('input');
      desc.addEventListener('input', () => { line.description = desc.value; });
      qty.addEventListener('input', () => { line.quantity = Number(qty.value) || 0; render(); });
      rate.addEventListener('input', () => { line.rate = rate.value; render(); });
      tr.querySelector('.remove').addEventListener('click', () => {
        state.lines.splice(index, 1); render();
      });
      tr.querySelector('td.amount').textContent =
        formatMoney(lineAmountCents(line.quantity, toCents(line.rate)), state.meta.currency);
      body.appendChild(tr);
    });
  }

  function renderTotals() {
    const totals = computeTotals(state.lines, state.meta);
    $('sum-subtotal').textContent = money(totals.subtotalCents);
    $('sum-discount').textContent = '−' + money(totals.discountCents);
    $('sum-tax').textContent = money(totals.taxCents);
    $('sum-total').textContent = money(totals.totalCents);
    $('title-business').textContent = state.meta.business || 'Your business';
    $('title-client').textContent = state.meta.client ? 'Prepared for ' + state.meta.client : '';
    $('title-quote').textContent = [state.meta.quote, state.meta.date].filter(Boolean).join(' · ');
  }

  function render() { renderLines(); renderTotals(); persist(); }

  function escapeAttr(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function persist() {
    try { localStorage.setItem('quotekit', JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem('quotekit') || 'null');
      if (saved && Array.isArray(saved.lines)) { state.meta = { ...state.meta, ...saved.meta }; state.lines = saved.lines; }
    } catch (e) { /* ignore corrupt state */ }
  }

  function wire() {
    $('add-line').addEventListener('click', () => {
      state.lines.push({ description: '', quantity: 1, rate: '0.00' });
      render();
      const rows = $('lines').querySelectorAll('input[aria-label="Description"]');
      if (rows.length) rows[rows.length - 1].focus();
    });

    $('btn-import').addEventListener('click', () => { $('csv-panel').hidden = !$('csv-panel').hidden; });

    $('btn-parse-csv').addEventListener('click', () => {
      const rows = parseCsv($('csv-text').value);
      if (!rows.length) { $('csv-status').textContent = 'No usable rows found — expected description,quantity,rate'; return; }
      state.lines.push(...rows);
      $('csv-status').textContent = `Imported ${rows.length} line${rows.length === 1 ? '' : 's'}.`;
      $('csv-text').value = '';
      render();
    });

    $('file').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      $('csv-text').value = await file.text();
      $('btn-parse-csv').click();
    });

    $('btn-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = (state.meta.quote || 'quote') + '.json';
      link.click();
      URL.revokeObjectURL(link.href);
    });

    $('load-file').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const loaded = JSON.parse(await file.text());
        if (!Array.isArray(loaded.lines)) throw new Error('no lines');
        state.meta = { ...state.meta, ...loaded.meta };
        state.lines = loaded.lines;
        document.querySelectorAll('[id^="meta-"]').forEach((input) => {
          const key = input.id.replace('meta-', '');
          if (key in state.meta) input.value = state.meta[key];
        });
        render();
      } catch (error) { alert('That file is not a QuoteKit JSON export.'); }
    });

    $('btn-print').addEventListener('click', () => window.print());
    $('btn-clear').addEventListener('click', () => {
      if (!confirm('Clear this quote?')) return;
      state.lines = []; state.meta.notes = ''; $('meta-notes').value = '';
      render();
    });
  }

  restore();
  bindMeta();
  wire();
  render();
})();
