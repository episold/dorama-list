// 編輯排序、增刪、評價與輸出（SNS 圖片 / 純文字 / CSV）
window.OutputView = (() => {
  const { $, esc, displayTitle, timeKey, showToast, RATINGS, RATING_BY_ID, getTags, ratingSortRank } = window.App;

  const FONT_SCALE_KEY = "dorama-maker-font-scale";
  let currentFormat = "image";
  let currentTpl = "editorial";
  let currentPage = 0;
  let lastOrderBeforeSort = null;
  let dragId = null;

  // Restore saved font scale (80–130%)
  try {
    const savedScale = parseInt(localStorage.getItem(FONT_SCALE_KEY) || "100", 10);
    if (savedScale >= 80 && savedScale <= 130) {
      $("fontScale").value = String(savedScale);
    }
  } catch { /* ignore */ }

  function syncFontScaleUI() {
    const pct = parseInt($("fontScale").value, 10) || 100;
    $("fontScaleVal").textContent = `${pct}%`;
    $("fontReset").hidden = pct === 100;
    $("fontSmaller").disabled = pct <= 80;
    $("fontLarger").disabled = pct >= 130;
  }
  syncFontScaleUI();

  function setFontScale(pct) {
    const clamped = Math.max(80, Math.min(130, Math.round(pct / 5) * 5));
    $("fontScale").value = String(clamped);
    try { localStorage.setItem(FONT_SCALE_KEY, String(clamped)); } catch { /* ignore */ }
    syncFontScaleUI();
    renderExport();
  }

  function getOpts() {
    return {
      heading: $("heading").value.trim() || "我的日劇清單",
      subheading: $("subheading").value.trim(),
      showRating: $("optShowRating").checked,
      showLead: $("optShowLead").checked,
      showOrig: $("optShowOrig").checked,
      fontScale: (parseInt($("fontScale").value, 10) || 100) / 100,
    };
  }

  function renderEditCards() {
    const items = window.App.list();
    if (!items.length) {
      $("editCards").innerHTML = `<li class="empty-state">尚未挑選任何日劇。可回上一頁勾選，或點上方「＋ 新增劇目到清單」。</li>`;
      return;
    }

    $("editCards").innerHTML = items
      .map((d, idx) => {
        const meta = window.App.getMeta(d.id);
        const sub = [
          `${d.y || ""} ${d.s || ""}`.trim(),
          d.st,
          d.lead ? `主演：${d.lead}` : "",
        ]
          .filter(Boolean)
          .join(" · ");

        const tags = getTags(meta);
        const pills = RATINGS.map((r) => {
          const on = tags.includes(r.id);
          return `<button type="button" class="rate-pill" data-rate="${r.id}" aria-pressed="${on}">${r.emoji} ${r.label}</button>`;
        }).join("");

        return (
          `<li class="edit-card" draggable="true" data-id="${d.id}">` +
            `<div class="drag-col">` +
              `<span class="drag-handle" title="拖曳調整順序">≡</span>` +
              `<span class="order-num">${idx + 1}</span>` +
            `</div>` +
            `<div class="card-main">` +
              `<div class="card-top">` +
                `<div>` +
                  `<div class="card-title">${esc(displayTitle(d))}</div>` +
                  `<div class="card-sub">${esc(sub)}</div>` +
                `</div>` +
                `<div class="card-moves">` +
                  `<button type="button" class="icon-btn" data-move="up" aria-label="上移"${idx === 0 ? " disabled" : ""}>▲</button>` +
                  `<button type="button" class="icon-btn" data-move="down" aria-label="下移"${idx === items.length - 1 ? " disabled" : ""}>▼</button>` +
                  `<button type="button" class="icon-btn" data-del="1" aria-label="移除">✕</button>` +
                `</div>` +
              `</div>` +
              `<div class="rating-bar">${pills}</div>` +
              `<input type="text" class="note-input" data-note="1" maxlength="40" placeholder="自訂評價或短評（選填，例：必看、哭爆…）" value="${esc(meta.note || "")}">` +
            `</div>` +
          `</li>`
        );
      })
      .join("");
  }

  function buildText(items, opts) {
    const lines = [opts.heading];
    if (opts.subheading) lines.push(opts.subheading);
    lines.push(`共 ${items.length} 部`, "");

    items.forEach((d, idx) => {
      const meta = window.App.getMeta(d.id);
      const tags = getTags(meta);
      const tagStr = tags.map((id) => `${RATING_BY_ID[id].emoji}${RATING_BY_ID[id].label}`).join(" ");
      const title =
        opts.showOrig && d.zh && d.t && d.zh !== d.t
          ? `${d.zh}（${d.t}）`
          : displayTitle(d);
      const bits = [`${idx + 1}. ${title}`];
      const tag = [d.y, d.s].filter(Boolean).join(" ");
      if (tag) bits.push(`[${tag}]`);
      if (opts.showLead && d.lead) bits.push(`主演：${d.lead}`);
      if (opts.showRating && tagStr) bits.push(tagStr);
      if (opts.showRating && meta.note) bits.push(`— ${meta.note}`);
      lines.push(bits.join(" "));
    });
    return lines.join("\n");
  }

  function csvCell(v) {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function buildCsv(items) {
    const header = ["順序", "年份", "季節", "劇名中文", "劇名原文", "主演", "電視台", "時段", "類型", "首播日", "評價", "短評"];
    const rows = [header.map(csvCell).join(",")];
    items.forEach((d, idx) => {
      const meta = window.App.getMeta(d.id);
      const tags = getTags(meta);
      const ratingText = tags.map((id) => `${RATING_BY_ID[id].emoji} ${RATING_BY_ID[id].label}`).join(" / ");
      rows.push(
        [
          idx + 1,
          d.y || "",
          d.s || "",
          d.zh || "",
          d.t || "",
          d.lead || "",
          d.st || "",
          d.slot || "",
          d.type || "",
          d.date || "",
          ratingText,
          meta.note || "",
        ]
          .map(csvCell)
          .join(",")
      );
    });
    return rows.join("\n");
  }

  function renderExport() {
    const items = window.App.list();
    const opts = getOpts();

    $("imagePane").hidden = currentFormat !== "image";
    $("textPane").hidden = currentFormat !== "text";
    $("csvPane").hidden = currentFormat !== "csv";

    if (currentFormat === "image") {
      const { canvas, pageIdx, pageCount } = window.SnsTemplates.renderPage(items, currentTpl, currentPage, opts);
      currentPage = pageIdx;
      $("shotImg").src = canvas.toDataURL("image/png");
      $("pageInfo").textContent = `第 ${pageIdx + 1} / ${pageCount} 張`;
      $("prevPage").disabled = pageIdx <= 0;
      $("nextPage").disabled = pageIdx >= pageCount - 1;
      $("saveAll").hidden = pageCount <= 1;
    } else if (currentFormat === "text") {
      $("textOut").value = buildText(items, opts);
    } else {
      $("csvOut").value = buildCsv(items);
    }
  }

  function render() {
    renderEditCards();
    renderExport();
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyToClipboard(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
    } catch {
      const ta = currentFormat === "csv" ? $("csvOut") : $("textOut");
      ta.select();
      document.execCommand("copy");
      showToast(okMsg);
    }
  }

  // --- Event bindings: Edit Pane ---
  $("editCards").addEventListener("click", (e) => {
    const card = e.target.closest(".edit-card");
    if (!card) return;
    const id = card.dataset.id;

    const rateBtn = e.target.closest("[data-rate]");
    if (rateBtn) {
      const rId = rateBtn.dataset.rate;
      const cur = getTags(window.App.getMeta(id));
      const next = cur.includes(rId) ? cur.filter((x) => x !== rId) : [...cur, rId];
      window.App.setMeta(id, { ratings: next });
      return;
    }

    if (e.target.closest("[data-del]")) {
      window.App.remove([id]);
      return;
    }

    const moveBtn = e.target.closest("[data-move]");
    if (moveBtn) {
      const ids = window.App.list().map((d) => d.id);
      const i = ids.indexOf(id);
      const j = moveBtn.dataset.move === "up" ? i - 1 : i + 1;
      if (j >= 0 && j < ids.length) {
        [ids[i], ids[j]] = [ids[j], ids[i]];
        window.App.setOrder(ids);
      }
    }
  });

  // Note input (debounced live export update without re-rendering cards & losing focus)
  $("editCards").addEventListener("input", (e) => {
    if (!e.target.matches("[data-note]")) return;
    const id = e.target.closest(".edit-card")?.dataset.id;
    if (!id) return;
    clearTimeout(renderExport._t);
    // Update state silently without rebuilding card DOM so caret stays intact
    const cur = window.App.getMeta(id);
    cur.note = e.target.value;
    window.App.setMeta(id, { note: e.target.value });
  });

  // Drag & Drop sorting
  $("editCards").addEventListener("dragstart", (e) => {
    const card = e.target.closest(".edit-card");
    if (!card) return;
    dragId = card.dataset.id;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  });

  $("editCards").addEventListener("dragover", (e) => {
    e.preventDefault();
    const over = e.target.closest(".edit-card");
    $("editCards").querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
    if (over && over.dataset.id !== dragId) over.classList.add("drag-over");
  });

  $("editCards").addEventListener("drop", (e) => {
    e.preventDefault();
    const target = e.target.closest(".edit-card");
    $("editCards").querySelectorAll(".drag-over, .dragging").forEach((el) => el.classList.remove("drag-over", "dragging"));
    if (!dragId || !target || target.dataset.id === dragId) return;
    const ids = window.App.list().map((d) => d.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(target.dataset.id);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    dragId = null;
    window.App.setOrder(ids);
  });

  $("editCards").addEventListener("dragend", () => {
    dragId = null;
    $("editCards").querySelectorAll(".drag-over, .dragging").forEach((el) => el.classList.remove("drag-over", "dragging"));
  });

  // Touch drag-and-drop on mobile (.drag-handle)
  let touchDragId = null;
  $("editCards").addEventListener("touchstart", (e) => {
    const handle = e.target.closest(".drag-handle");
    if (!handle) return;
    const card = handle.closest(".edit-card");
    if (!card) return;
    touchDragId = card.dataset.id;
    card.classList.add("dragging");
  }, { passive: true });

  $("editCards").addEventListener("touchmove", (e) => {
    if (!touchDragId) return;
    e.preventDefault();
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const over = el?.closest?.(".edit-card");
    $("editCards").querySelectorAll(".drag-over").forEach((c) => c.classList.remove("drag-over"));
    if (over && over.dataset.id !== touchDragId) over.classList.add("drag-over");
  }, { passive: false });

  $("editCards").addEventListener("touchend", () => {
    if (!touchDragId) return;
    const target = $("editCards").querySelector(".edit-card.drag-over");
    $("editCards").querySelectorAll(".drag-over, .dragging").forEach((el) => el.classList.remove("drag-over", "dragging"));
    if (target && target.dataset.id !== touchDragId) {
      const ids = window.App.list().map((d) => d.id);
      const from = ids.indexOf(touchDragId);
      const to = ids.indexOf(target.dataset.id);
      if (from >= 0 && to >= 0) {
        ids.splice(from, 1);
        ids.splice(to, 0, touchDragId);
        window.App.setOrder(ids);
      }
    }
    touchDragId = null;
  });

  // Sort buttons
  function applySort(cmp) {
    const items = window.App.list();
    lastOrderBeforeSort = items.map((d) => d.id);
    $("undoSort").hidden = false;
    items.sort(cmp);
    window.App.setOrder(items.map((d) => d.id));
  }

  $("sortAsc").addEventListener("click", () => applySort((a, b) => timeKey(a).localeCompare(timeKey(b))));
  $("sortDesc").addEventListener("click", () => applySort((a, b) => timeKey(b).localeCompare(timeKey(a))));
  $("sortRating").addEventListener("click", () =>
    applySort((a, b) => {
      const ra = ratingSortRank(window.App.getMeta(a.id));
      const rb = ratingSortRank(window.App.getMeta(b.id));
      return ra - rb || timeKey(b).localeCompare(timeKey(a));
    })
  );
  $("undoSort").addEventListener("click", () => {
    if (!lastOrderBeforeSort) return;
    window.App.setOrder(lastOrderBeforeSort);
    lastOrderBeforeSort = null;
    $("undoSort").hidden = true;
  });
  $("clearAll").addEventListener("click", () => {
    if (!window.App.list().length) return;
    if (confirm("確定要清空所有已選日劇嗎？")) window.App.clearAll();
  });

  // Add custom drama
  $("customForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const zh = $("cTitle").value.trim();
    if (!zh) return;
    window.App.addCustom({
      zh,
      orig: $("cOrig").value.trim(),
      y: $("cYear").value,
      s: $("cSeason").value,
      lead: $("cLead").value.trim(),
    });
    e.target.reset();
    $("cYear").value = "2026";
    showToast(`已新增「${zh}」到清單`);
  });

  // --- Event bindings: Export Pane ---
  $("formatSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-format]");
    if (!btn) return;
    currentFormat = btn.dataset.format;
    $("formatSeg").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    renderExport();
  });

  $("templateSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tpl]");
    if (!btn) return;
    currentTpl = btn.dataset.tpl;
    currentPage = 0;
    $("templateSeg").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    renderExport();
  });

  ["heading", "subheading"].forEach((id) => $(id).addEventListener("input", renderExport));
  ["optShowRating", "optShowLead", "optShowOrig"].forEach((id) => $(id).addEventListener("change", () => {
    currentPage = 0;
    renderExport();
  }));

  $("prevPage").addEventListener("click", () => { currentPage--; renderExport(); });
  $("nextPage").addEventListener("click", () => { currentPage++; renderExport(); });

  $("fontScale").addEventListener("input", () => setFontScale(parseInt($("fontScale").value, 10) || 100));
  $("fontSmaller").addEventListener("click", () => setFontScale((parseInt($("fontScale").value, 10) || 100) - 5));
  $("fontLarger").addEventListener("click", () => setFontScale((parseInt($("fontScale").value, 10) || 100) + 5));
  $("fontReset").addEventListener("click", () => setFontScale(100));

  $("saveOne").addEventListener("click", () => {
    const items = window.App.list();
    const opts = getOpts();
    const { canvas, pageIdx, pageCount } = window.SnsTemplates.renderPage(items, currentTpl, currentPage, opts);
    const suffix = pageCount > 1 ? `_${pageIdx + 1}` : "";
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${opts.heading}_${currentTpl}${suffix}.png`);
    }, "image/png");
  });

  $("saveAll").addEventListener("click", async () => {
    const items = window.App.list();
    const opts = getOpts();
    const pages = window.SnsTemplates.paginate(items, currentTpl, opts);
    for (let i = 0; i < pages.length; i++) {
      const { canvas } = window.SnsTemplates.renderPage(items, currentTpl, i, opts);
      await new Promise((resolve) =>
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, `${opts.heading}_${currentTpl}_${i + 1}.png`);
          setTimeout(resolve, 180);
        }, "image/png")
      );
    }
    showToast(`已開始下載全部 ${pages.length} 張圖片`);
  });

  $("copyText").addEventListener("click", () => copyToClipboard($("textOut").value, "已複製純文字到剪貼簿"));
  $("downloadTxt").addEventListener("click", () => {
    const opts = getOpts();
    downloadBlob(new Blob([$("textOut").value], { type: "text/plain;charset=utf-8" }), `${opts.heading}.txt`);
  });

  $("copyCsv").addEventListener("click", () => copyToClipboard($("csvOut").value, "已複製 CSV 到剪貼簿"));
  $("downloadCsv").addEventListener("click", () => {
    const opts = getOpts();
    downloadBlob(new Blob(["\uFEFF" + $("csvOut").value], { type: "text/csv;charset=utf-8" }), `${opts.heading}.csv`);
  });

  // Mobile tabs
  document.querySelector(".mobile-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    const tab = btn.dataset.tab;
    document.querySelectorAll(".mobile-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
    document.querySelector(".output-grid").dataset.activeTab = tab;
    if (tab === "export") renderExport();
  });

  // Re-render when state changes (preserve active note input focus!)
  window.App.onChange(() => {
    if (location.hash !== "#output") return;
    const active = document.activeElement;
    if (active && active.matches("[data-note]")) {
      renderExport();
    } else {
      render();
    }
  });

  return { render };
})();
