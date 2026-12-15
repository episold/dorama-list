// 挑選畫面與共用狀態
(() => {
  const ALL = window.DRAMAS;
  const SEASONS = { 冬: "冬（1月期）", 春: "春（4月期）", 夏: "夏（7月期）", 秋: "秋（10月期）", 不分季: "不分季" };
  const ORDER = ["冬", "春", "夏", "秋", "不分季"];
  const STORE = "dorama-watched";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => s.normalize("NFKC").toLowerCase().replace(/[\s・･]/g, "");
  const timeKey = (d) => `${d.y}${ORDER.indexOf(d.s)}${d.date || "9999"}`;

  ALL.sort((a, b) => b.y - a.y || ORDER.indexOf(b.s) - ORDER.indexOf(a.s) || (a.date || "9999").localeCompare(b.date || "9999"));
  ALL.forEach((d) => { d.key = norm([d.t, d.zh, d.lead, d.cast].join(" ")); });
  const byId = new Map(ALL.map((d) => [d.id, d]));

  // 已選清單：Set 保留加入順序，也就是預設的排列順序
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(STORE)) || []; } catch { saved = []; }
  let picked = new Set(saved.filter((id) => byId.has(id)));
  const listeners = [];

  function commit() {
    try { localStorage.setItem(STORE, JSON.stringify([...picked])); } catch { /* 無法儲存時仍可使用 */ }
    listeners.forEach((fn) => fn());
  }

  // 劇名：中文譯名最大，括號接原文；沒有譯名時直接用原文
  const titleHtml = (d) => d.zh ? `${esc(d.zh)} <span class="orig">（${esc(d.t)}）</span>` : esc(d.t);
  const titleText = (d) => d.zh ? `${d.zh}（${d.t}）` : d.t;
  const leadHtml = (d) => d.lead ? `<div class="lead"><i>主演</i>${esc(d.lead)}</div>` : "";

  window.App = {
    SEASONS, $, esc, titleHtml, titleText, leadHtml, timeKey,
    list: () => [...picked].map((id) => byId.get(id)),
    add(ids) { ids.forEach((id) => picked.add(id)); commit(); },
    remove(ids) { ids.forEach((id) => picked.delete(id)); commit(); },
    setOrder(ids) { picked = new Set(ids); commit(); },
    onChange(fn) { listeners.push(fn); },
  };

  const filters = { y: new Set(), s: new Set(), type: new Set(), sg: new Set(), day: new Set(), band: new Set() };
  let shown = [];
  const uniq = (field) => [...new Set(ALL.map((d) => d[field]).filter(Boolean))];
  const tally = (field, v) => ALL.filter((d) => d[field] === v).length;
  const OPTIONS = {
    y: uniq("y").sort((a, b) => b - a),
    type: ["黃金檔", "深夜劇", "SP", "串流", "大河", "晨間", "夜間", "未分類"].filter((t) => ALL.some((d) => d.type === t)),
    sg: uniq("sg").sort((a, b) => tally("sg", b) - tally("sg", a)),
    s: [...ORDER],
    day: [..."月火水木金土日"],
    band: ["19–21時", "22時台", "23時台", "深夜 (0–4時)", "白天 (4–18時)"],
  };

  document.querySelectorAll(".chips").forEach((box) => {
    const name = box.dataset.filter;
    box.innerHTML = OPTIONS[name].map((v) => `<button type="button" aria-pressed="false" data-value="${esc(v)}">${esc(v)}</button>`).join("");
    box.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const value = name === "y" ? Number(btn.dataset.value) : btn.dataset.value;
      const on = !filters[name].has(value);
      on ? filters[name].add(value) : filters[name].delete(value);
      btn.setAttribute("aria-pressed", on);
      renderList();
    });
  });

  document.querySelectorAll("select").forEach((sel) => {
    const name = sel.dataset.filter;
    sel.innerHTML = `<option value="">全部</option>` + OPTIONS[name].map((v) => `<option>${esc(v)}</option>`).join("");
    sel.addEventListener("change", () => {
      filters[name] = new Set(sel.value ? [sel.value] : []);
      renderList();
    });
  });

  function renderList() {
    const words = $("q").value.split(/\s+/).map(norm).filter(Boolean);
    shown = ALL.filter((d) =>
      Object.entries(filters).every(([k, set]) => !set.size || set.has(d[k])) && words.every((w) => d.key.includes(w)));
    let last = "";
    const html = [];
    for (const d of shown) {
      const group = `${d.y} ${SEASONS[d.s]}`;
      if (group !== last) { html.push(`<li class="group">${group}</li>`); last = group; }
      const cast = !d.lead && d.cast ? `<div class="cast">出演：${esc(d.cast.split("、").slice(0, 4).join("、"))}</div>` : "";
      const where = [d.st, d.slot, d.date && `${d.date} 開播`].filter(Boolean).map(esc).join(" · ");
      html.push(`<li><label class="item"><input type="checkbox" data-id="${d.id}"${picked.has(d.id) ? " checked" : ""}>
        <div class="info"><div class="title">${titleHtml(d)}</div>${leadHtml(d)}${cast}
        <div class="meta"><span class="tag">${esc(d.type)}</span>${where}</div></div></label></li>`);
    }
    $("list").innerHTML = html.join("") || `<li class="empty">沒有符合的作品</li>`;
    $("count").textContent = `符合 ${shown.length} 部／全部 ${ALL.length} 部`;
  }

  function renderPicked() {
    const list = window.App.list();
    document.querySelectorAll(".picked").forEach((el) => { el.textContent = list.length; });
    $("preview").innerHTML = list.map((d) =>
      `<div class="row1"><span>${titleHtml(d)}<small>${d.y} ${d.s}${d.lead ? " · " + esc(d.lead) : ""}</small></span>
       <button type="button" data-id="${d.id}" aria-label="移除 ${esc(d.t)}">✕</button></div>`).join("")
      || `<p class="hint">左邊勾選後會出現在這裡。</p>`;
    document.querySelectorAll("#list input").forEach((box) => { box.checked = picked.has(box.dataset.id); });
  }

  $("list").addEventListener("change", (e) => {
    const id = e.target.dataset.id;
    e.target.checked ? window.App.add([id]) : window.App.remove([id]);
  });
  $("preview").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (btn) window.App.remove([btn.dataset.id]);
  });
  $("checkAll").addEventListener("click", () => window.App.add(shown.map((d) => d.id)));
  $("uncheckAll").addEventListener("click", () => window.App.remove(shown.map((d) => d.id)));
  $("toggle").addEventListener("click", (e) => {
    const open = document.querySelector(".filters").classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", open);
  });
  $("reset").addEventListener("click", () => {
    Object.values(filters).forEach((set) => set.clear());
    document.querySelectorAll(".chips button").forEach((b) => b.setAttribute("aria-pressed", "false"));
    document.querySelectorAll("select").forEach((s) => { s.value = ""; });
    $("q").value = "";
    renderList();
  });
  let timer = 0;
  $("q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(renderList, 150); });

  window.App.onChange(renderPicked);
  renderList();
  renderPicked();
})();
