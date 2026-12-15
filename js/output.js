// 排序與輸出畫面
(() => {
  const { $, SEASONS, titleHtml, titleText, leadHtml, timeKey } = window.App;
  const cards = $("cards");
  let style = "guide", format = "image", page = 0, previous = null, shotUrl = "";
  const visible = () => !$("outputView").hidden;

  function renderCards() {
    cards.innerHTML = window.App.list().map((d) => `<li class="card" data-id="${d.id}">
      <span class="handle" aria-hidden="true">≡</span><span class="num"></span>
      <div class="info"><div class="title">${titleHtml(d)}</div>${leadHtml(d)}<div class="meta">${d.y} ${SEASONS[d.s]}</div></div>
      <span class="moves"><button type="button" data-move="-1" aria-label="上移">▲</button><button type="button" data-move="1" aria-label="下移">▼</button></span>
      <button type="button" class="remove" aria-label="移除">✕</button></li>`).join("")
      || `<li class="empty">還沒有勾選任何日劇。<br><a href="#">回去挑選</a></li>`;
  }

  const domOrder = () => [...cards.querySelectorAll(".card")].map((c) => c.dataset.id);

  // 拖曳排序：滑鼠與觸控共用。移動的是鄰近卡片，被拖的卡片留在原節點
  cards.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest(".handle");
    if (!handle) return;
    e.preventDefault();
    const card = handle.closest(".card");
    card.classList.add("dragging");
    previous = null;
    const move = (ev) => {
      const middle = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
      while (card.previousElementSibling && ev.clientY < middle(card.previousElementSibling)) cards.insertBefore(card.previousElementSibling, card.nextElementSibling);
      while (card.nextElementSibling && ev.clientY > middle(card.nextElementSibling)) cards.insertBefore(card.nextElementSibling, card);
      if (ev.clientY < 70) window.scrollBy(0, -14);
      else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
    };
    const end = () => {
      card.classList.remove("dragging");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.App.setOrder(domOrder());
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  });

  cards.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    if (e.target.closest(".remove")) return window.App.remove([card.dataset.id]);
    const step = Number(e.target.closest("[data-move]")?.dataset.move);
    if (!step) return;
    const ids = domOrder();
    const i = ids.indexOf(card.dataset.id), j = i + step;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    window.App.setOrder(ids);
  });

  function sortByTime(direction) {
    previous = window.App.list().map((d) => d.id);
    const sorted = window.App.list().sort((a, b) => direction * timeKey(a).localeCompare(timeKey(b)));
    window.App.setOrder(sorted.map((d) => d.id));
    $("undo").hidden = false;
  }
  $("asc").addEventListener("click", () => sortByTime(1));
  $("desc").addEventListener("click", () => sortByTime(-1));
  $("undo").addEventListener("click", () => {
    if (previous) window.App.setOrder(previous);
    previous = null;
    $("undo").hidden = true;
  });

  // 清空要按兩次，避免誤按
  let armed = 0;
  $("clear").addEventListener("click", (e) => {
    const button = e.currentTarget;
    const disarm = () => { clearTimeout(armed); armed = 0; button.textContent = "全部清空"; };
    if (!armed) { button.textContent = "再按一次確定清空"; armed = setTimeout(disarm, 3000); return; }
    disarm();
    window.App.setOrder([]);
  });

  const heading = () => $("heading").value.trim() || "我看過的日劇";

  function asText() {
    const list = window.App.list();
    return [`${heading()}（${list.length} 部）`, "",
      ...list.map((d, i) => `${i + 1}. ${titleText(d)}${d.lead ? `｜主演：${d.lead}` : ""}｜${d.y} ${d.s}`)].join("\n");
  }

  function asCsv() {
    const cell = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = [["順序", "劇名中文", "劇名原文", "主演", "年份", "季節", "電視台", "時段", "類型", "首播日"],
      ...window.App.list().map((d, i) => [i + 1, d.zh, d.t, d.lead, d.y, d.s, d.st, d.slot, d.type, d.date])];
    return rows.map((r) => r.map(cell).join(",")).join("\r\n");
  }

  const toBlob = (el) => new Promise((done) => el.toBlob(done, "image/png"));

  async function renderImage() {
    const list = window.App.list();
    const total = list.length ? window.ListImage.pages(style, list) : 0;
    page = Math.min(page, Math.max(total - 1, 0));
    $("pageNo").textContent = total ? `第 ${page + 1}／${total} 張` : "清單是空的";
    $("prev").disabled = page <= 0;
    $("next").disabled = page >= total - 1;
    $("savePng").disabled = $("saveAll").disabled = !total;
    $("shot").hidden = !total;
    if (!total) return;
    const blob = await toBlob(window.ListImage.render(style, list, page, heading()));
    URL.revokeObjectURL(shotUrl);
    shotUrl = URL.createObjectURL(blob);
    $("shot").src = shotUrl;
  }

  function renderExport() {
    $("imagePane").hidden = format !== "image";
    $("textPane").hidden = format !== "text";
    $("csvPane").hidden = format !== "csv";
    if (format === "image") renderImage();
    else if (format === "text") $("textOut").value = asText();
    else $("csvOut").value = asCsv();
  }

  function download(name, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const segment = (id, key, apply) => $(id).addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    $(id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    apply(button.dataset[key]);
    renderExport();
  });
  segment("format", "format", (v) => { format = v; });
  segment("styles", "style", (v) => { style = v; page = 0; });
  $("prev").addEventListener("click", () => { page -= 1; renderImage(); });
  $("next").addEventListener("click", () => { page += 1; renderImage(); });
  let timer = 0;
  $("heading").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(renderExport, 250); });

  async function savePage(n) {
    const el = window.ListImage.render(style, window.App.list(), n, heading());
    download(`我的日劇清單_${n + 1}.png`, await toBlob(el));
  }
  $("savePng").addEventListener("click", () => savePage(page));
  $("saveAll").addEventListener("click", async () => {
    for (let n = 0; n < window.ListImage.pages(style, window.App.list()); n++) {
      await savePage(n);
      await new Promise((done) => setTimeout(done, 400));
    }
  });
  $("txt").addEventListener("click", () => download("我的日劇清單.txt", new Blob([asText()], { type: "text/plain;charset=utf-8" })));
  $("csv").addEventListener("click", () => download("我的日劇清單.csv", new Blob(["﻿" + asCsv()], { type: "text/csv;charset=utf-8" })));
  $("copy").addEventListener("click", async (e) => {
    const button = e.currentTarget;
    try { await navigator.clipboard.writeText(asText()); button.textContent = "已複製"; }
    catch { $("textOut").select(); button.textContent = "已選取，請手動複製"; }
    setTimeout(() => { button.textContent = "複製文字"; }, 2000);
  });

  document.querySelector(".tabs").addEventListener("click", (e) => {
    const tab = e.target.closest("button")?.dataset.tab;
    if (!tab) return;
    document.querySelector(".output").dataset.tab = tab;
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab));
  });

  function route() {
    const out = location.hash === "#output";
    $("outputView").hidden = !out;
    $("pickView").hidden = out;
    $("nav").textContent = out ? "← 回去挑選" : "整理與輸出 →";
    $("nav").setAttribute("href", out ? "#" : "#output");
    if (out) { renderCards(); renderExport(); window.scrollTo(0, 0); }
  }
  window.addEventListener("hashchange", route);
  window.App.onChange(() => { if (visible()) { renderCards(); renderExport(); } });
  route();
})();
