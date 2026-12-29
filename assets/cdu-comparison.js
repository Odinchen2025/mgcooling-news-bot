/* Snapshot from the V2.5 product catalogue. No external fetches or embedded assets. */
'use strict';
function mountComparison(root, note, esc) {
  const products = [
    ["Vertiv CoolChip 70", "L2A", "70 kW", "15°C", "60", "待核", "110–120 / 208–240 VAC 1φ", "2300 × 600 × 1200", "N+1 風扇", "原廠手冊", "https://www.vertiv.com/49daea/globalassets/shared/vertiv-coolchip-cdu-br-en-gl-sl-80233-web.pdf#page=8"],
    ["Vertiv CoolChip 121", "液對液（原廠表列 L2I）", "121 kW", "4°C", "120", "待核", "110–120 / 208–240 VAC；46–52 VDC", "175 × 445 × 850", "待核", "原廠手冊", "https://www.vertiv.com/49daea/globalassets/shared/vertiv-coolchip-cdu-br-en-gl-sl-80233-web.pdf#page=8"],
    ["Vertiv CoolChip 600", "液對液（原廠表列 L2I）", "600 kW", "4°C", "900", "待核", "400 / 480 VAC 3φ", "2000 × 600 × 1200", "待核", "原廠手冊", "https://www.vertiv.com/49daea/globalassets/shared/vertiv-coolchip-cdu-br-en-gl-sl-80233-web.pdf#page=8"],
    ["Vertiv CoolChip 1350", "液對液（原廠表列 L2I）", "1,368 kW", "4°C", "1,200", "待核", "400 / 480 VAC 3φ", "2069 × 900 × 1243", "待核", "原廠手冊", "https://www.vertiv.com/49daea/globalassets/shared/vertiv-coolchip-cdu-br-en-gl-sl-80233-web.pdf#page=8"],
    ["Vertiv CoolChip 2300", "L2L In-row", "2,300 kW", "4°C", "3,400", "待核", "400 / 480 VAC 3φ", "2400 × 1200 × 1200", "泵浦備援／VSD（系列資料）", "原廠手冊", "https://www.vertiv.com/49daea/globalassets/shared/vertiv-coolchip-cdu-br-en-gl-sl-80233-web.pdf#page=8"],
    ["Motivair MCDU-70", "液冷 CDU", "2,500 kW", "待核", "1.5 LPM/kW（目標）", "待核", "待核", "待核", "雙熱交換器／並聯過濾；6 台可組 4+2", "原廠公告：可訂購", "https://www.motivaircorp.com/news/motivair-by-schneider-electric-announces-new-cdu/"],
    ["CoolIT CHx3000", "L2L", "3,000 kW", "待核", "4,500", "50 psi（原廠標示）", "待核", "待核", "冷卻液健康監測", "原廠搜尋摘要；全文未開啟", "https://www.coolitsystems.com/cdu-product/chx3000/"],
    ["台達 GoCool 3MW", "L2L", "3,000 kW", "待核", "待核", "待核", "待核", "待核", "一次／二次側隔離", "COMPUTEX 2026 展示", "https://www.deltaww.com/zh-TW/landing/Computex-2026"],
    ["台達 HVDC In-row", "L2L In-row", "2,400 kW", "待核", "待核", "待核", "800 VDC", "待核", "N+1 泵浦", "COMPUTEX 2026 展示", "https://www.deltaww.com/zh-TW/landing/Computex-2026"],
    ["台達 Stack-up In-row", "L2L In-row", "1,500 kW", "待核", "待核", "待核", "待核", "待核", "In-rack 模組堆疊", "COMPUTEX 2026 展示", "https://www.deltaww.com/zh-TW/landing/Computex-2026"],
    ["台達 GoCool L2A", "L2A", "260 kW", "待核", "待核", "待核", "待核", "待核", "待核", "COMPUTEX 2026 展示", "https://www.deltaww.com/zh-TW/landing/Computex-2026"],
    ["台達 HVDC 3.6MW", "L2L", "3,600 kW", "待核", "待核", "待核", "800 VDC", "待核", "三個熱插拔 25 kW 泵浦", "OCP 2026 展示；量產待核", "https://brandnews.deltaww.com/EN/BrandCircleDetail/12845"]
  ];
  const vendors = [
    ['all', '全部'], ['vertiv', 'Vertiv', 'Vertiv'], ['motivair', 'Motivair', 'Motivair'],
    ['coolit', 'CoolIT Systems', 'CoolIT'], ['delta', '台達電', '台達']
  ];
  const fields = ['廠牌與型號', '架構', '冷卻能力', 'ATD', '流量', '可用揚程', '供電', '尺寸 H × W × D（mm）', '備援與維護', '資料狀態與來源'];
  const models = products.map((row, i) => {
    const [key, vendor, prefix] = vendors.find(([, , name]) => name && row[0].startsWith(name + ' '));
    return {i, row, key, vendor, model: row[0].slice(prefix.length + 1)};
  });
  const chosen = new Set();
  let filter = 'all', view = 'cards', lastView = 'cards';
  const source = row => {
    const url = new URL(row[10]);
    if (url.protocol !== 'https:' || url.username || url.password) return esc(row[9]);
    return `<a class="mgp-link" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer"
      aria-label="${esc(row[0])} 原廠來源，另開分頁">${esc(row[9])}<span aria-hidden="true"> ↗</span></a>`;
  };
  const value = (row, col) => {
    if (col === 9) return source(row);
    if (row[col] === '待核') return '<span class="mgp-tbc">待核</span>';
    return esc(row[col]) + (col === 4 && /^[\d,]+$/.test(row[col]) ? ' L/min' : '');
  };
  const brand = m => `<span class="mgp-brand">${esc(m.vendor)}</span>`;
  const pick = m => `<label class="mgp-pick">
    <input type="checkbox" data-mgp-pick="${m.i}" aria-label="選取 ${esc(m.row[0])} 加入比較">比較</label>`;
  const card = m => `<article class="mgp-card" data-mgp-vendor="${m.key}" data-mgp-card="${m.i}">
    <div class="mgp-line">${brand(m)}${pick(m)}</div>
    <h3>${esc(m.model)}</h3><div class="mgp-arch">${esc(m.row[1])}</div>
    <div class="mgp-line mgp-metrics"><strong>${esc(m.row[2])}</strong><span class="mgp-atd${m.row[3] === '待核' ? ' mgp-tbc' : ''}">ATD ${esc(m.row[3])}</span></div>
    <details class="mgp-detail">
      <summary aria-label="${esc(m.row[0])} 規格與來源">規格與來源</summary>
      <dl>${fields.slice(1).map((name, i) =>
        `<div><dt>${esc(name)}</dt><dd>${value(m.row, i + 1)}</dd></div>`).join('')}</dl>
    </details>
  </article>`;

  const filterButton = ([id, text]) => `<button type="button" class="mgp-filter"
    data-mgp-filter="${id}" data-mgp-vendor="${id}" aria-pressed="${id === 'all'}">
    ${esc(text)} <span>${id === 'all' ? models.length : models.filter(m => m.key === id).length}</span></button>`;
  const strip = (content, label) => `<div class="mgp-scroll" tabindex="0" role="region" aria-label="${label}">${content}</div>`;
  const allTable = () => strip(`<table class="mgp-full" aria-label="全部 12 款 CDU 規格表">
    <thead><tr>${fields.map(f => `<th scope="col">${esc(f)}</th>`).join('')}</tr></thead>
    <tbody>${models.map(m => `<tr data-mgp-vendor="${m.key}">
      <th scope="row">${brand(m)}<strong>${esc(m.model)}</strong>${pick(m)}</th>
      ${fields.slice(1).map((_, j) => `<td>${value(m.row, j + 1)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`, '規格總表，可左右捲動');

  // Compare only the catalogue text. Missing data and different operating
  // points do not establish the relative performance of two products.
  function fieldState(rows, col) {
    const values = rows.map(m => m.row[col]);
    if (values.includes('待核')) return '待核';
    return new Set(values).size > 1 ? '標示不同' : '';
  }

  function selectedTable() {
    const rows = models.filter(m => chosen.has(m.i));
    const atd = fieldState(rows, 3);
    const conditions = atd === '待核' ? 'ATD 資料不全' :
      atd ? 'ATD 不同' : 'ATD 標示相同';
    const checks = [4,5,6].filter(i => fieldState(rows,i) === '待核').map(i => fields[i]);
    const summary = `<div class="mgp-conditions" role="status">
      <strong>${conditions}，不作效能排名</strong>
      <p>${checks.length ? '尚待核對' + checks.join('、') + '。' : ''}比較冷卻能力前，請確認兩側水溫、流量、冷卻液與泵浦配置。</p>
    </div>`;
    const item = (name, col) => {
      const state = col === 9 ? '' : fieldState(rows, col);
      const label = state === '標示不同' ? '<span class="mgp-diff">標示不同</span>' : '';
      return `<tr><th scope="row">${esc(name)}${label}</th>
        ${rows.map(m => `<td>${value(m.row, col)}</td>`).join('')}</tr>`;
    };
    return summary + strip(`<table class="mgp-selected" aria-label="已選 ${rows.length} 款 CDU 規格比較">
      <thead><tr><th scope="col">比較項目</th>${rows.map(m => `<th scope="col" data-mgp-vendor="${m.key}">
        ${brand(m)}<strong>${esc(m.model)}</strong></th>`).join('')}</tr></thead>
      <tbody>${fields.slice(1).map((name, j) => item(name, j + 1)).join('')}</tbody>
    </table>`, '所選規格，可左右捲動');
  }

  root.innerHTML = note('benchmark') + `
    <section class="mgp-widget" aria-label="機型與規格">
      <div class="mgp-bar">
        <div class="mgp-filters" role="group" aria-label="依廠牌篩選">${vendors.map(filterButton).join('')}</div>
        <strong class="mgp-status" hidden></strong>
        <button type="button" class="mgp-switch" data-mgp-action="switch">12 款規格表</button>
      </div>
      <p class="mgp-hint"></p>
      <div class="mgp-grid">${models.map(card).join('')}</div>
      <div class="mgp-table" hidden></div>
      <div class="mgp-tray" hidden>
        <div class="mgp-traytop">
          <strong class="mgp-count" role="status"></strong>
          <button type="button" class="mgp-reset" data-mgp-action="clear">清除</button>
          <button type="button" class="mgp-compare" data-mgp-action="compare" disabled>並排比較</button>
        </div>
        <div class="mgp-chosen"></div>
      </div>
    </section>`;
  const widget = root.querySelector('.mgp-widget');
  const q = selector => widget.querySelector(selector);
  const grid = q('.mgp-grid'), table = q('.mgp-table'), tray = q('.mgp-tray');
  const change = q('.mgp-switch'), filters = q('.mgp-filters'), heading = q('.mgp-status');
  const labels = q('.mgp-chosen'), count = q('.mgp-count'), compare = q('.mgp-compare');

  function sync() {
    for (const input of widget.querySelectorAll('[data-mgp-pick]')) {
      input.checked = chosen.has(Number(input.dataset.mgpPick));
      input.disabled = chosen.size >= 4 && !input.checked;
      input.closest('.mgp-card,tr').classList.toggle('mgp-checked', input.checked);
    }
    tray.hidden = !chosen.size;
    count.textContent = `已選 ${chosen.size} / 4 款` + (chosen.size === 1 ? '，再選 1 款' : '');
    compare.disabled = chosen.size < 2;
    compare.textContent = view === 'compare' ? '返回選取' : '並排比較';
    labels.innerHTML = models.filter(m => chosen.has(m.i)).map(m =>
      `<button type="button" data-mgp-remove="${m.i}" data-mgp-vendor="${m.key}"
          aria-label="移除 ${esc(m.row[0])}">${esc(m.row[0])} <span aria-hidden="true">×</span></button>`
    ).join('');
  }

  function render() {
    const cards = view === 'cards';
    widget.classList.toggle('mgp-comparing', view === 'compare');
    filters.hidden = !cards;
    grid.hidden = !cards;
    table.hidden = cards;
    heading.hidden = cards;
    heading.textContent = view === 'compare' ? `已選 ${chosen.size} 款規格比較` : '全部 12 款規格表';
    change.textContent = cards ? '12 款規格表' : view === 'compare' ? '返回選取' : '返回產品卡';
    q('.mgp-hint').textContent = view === 'compare'
      ? (chosen.size > 2 ? '左右捲動查看其他機型。' : '')
      : cards ? '勾選 2 至 4 款即可並排比較，切換廠牌會保留已選機型。'
      : '左右捲動查看完整規格，勾選 2 至 4 款可另行比較。';
    for (const button of filters.querySelectorAll('[data-mgp-filter]'))
      button.setAttribute('aria-pressed', String(filter === button.dataset.mgpFilter));
    for (const item of grid.querySelectorAll('.mgp-card'))
      item.hidden = filter !== 'all' && filter !== item.dataset.mgpVendor;
    table.innerHTML = cards ? '' : view === 'compare' ? selectedTable() : allTable();
    sync();
  }

  function go(next) {
    view = next;
    render();
    change.focus({preventScroll:true});
    widget.scrollIntoView({block:'start'});
  }
  widget.addEventListener('change', e => {
    const el = e.target;
    if (!el.matches('[data-mgp-pick]')) return;
    const i = Number(el.dataset.mgpPick);
    if (!el.checked) chosen.delete(i);
    else if (chosen.size < 4) chosen.add(i);
    sync();
  });
  widget.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const {mgpFilter, mgpRemove, mgpAction} = btn.dataset;
    if (mgpFilter) {
      filter = mgpFilter;
      render();
    } else if (mgpAction === 'switch') {
      go(view === 'cards' ? 'all' : view === 'all' ? 'cards' : lastView);
    } else if (mgpAction === 'compare') {
      if (view === 'compare') return go(lastView);
      if (chosen.size < 2) return;
      lastView = view;
      go('compare');
    } else if (mgpAction === 'clear' || mgpRemove !== undefined) {
      if (mgpAction === 'clear') chosen.clear();
      else chosen.delete(Number(mgpRemove));
      if (view === 'compare' && chosen.size < 2) return go(lastView);
      if (view === 'compare') render();
      else sync();
      const fallback = labels.querySelector('button') || change;
      fallback.focus({preventScroll:true});
    }
  });
  render();
}
