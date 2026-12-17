// 主狀態管理、篩選器與挑選畫面
(() => {
  const STORE_KEY = "dorama-maker-v3";
  const SEASON_LABELS = {
    "冬": "冬（1月期）",
    "春": "春（4月期）",
    "夏": "夏（7月期）",
    "秋": "秋（10月期）",
    "不分季": "不分季（晨間／大河／夜間）",
  };
  const SEASON_ORDER = ["冬", "春", "夏", "秋", "不分季"];
  const TYPE_ORDER = ["黃金檔", "深夜劇", "SP", "串流", "大河", "晨間", "夜間", "未分類"];
  const DAY_ORDER = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];
  const BAND_ORDER = ["19–21時", "22時台", "23時台", "深夜 (0–4時)", "白天 (4–18時)"];

  const RATINGS = [
    { id: "love", emoji: "💖", label: "超愛", rank: 1 },
    { id: "good", emoji: "👍", label: "不錯", rank: 2 },
    { id: "ok", emoji: "🙂", label: "還行", rank: 3 },
    { id: "meh", emoji: "👎", label: "不推", rank: 4 },
    { id: "drop", emoji: "💨", label: "已棄", rank: 99 },
    { id: "rewatch", emoji: "🔁", label: "重刷", rank: 15 },
    { id: "ongoing", emoji: "📺", label: "尚未完結", rank: 25 },
  ];
  const RATING_BY_ID = Object.fromEntries(RATINGS.map((r) => [r.id, r]));
  const SCORE_TAG_SET = new Set(["love", "good", "ok", "meh", "drop"]);

  function getTags(meta) {
    if (!meta) return [];
    const raw = Array.isArray(meta.ratings)
      ? meta.ratings
      : meta.rating
      ? [meta.rating]
      : [];
    const set = new Set(raw.filter((id) => RATING_BY_ID[id]));
    return RATINGS.map((r) => r.id).filter((id) => set.has(id));
  }

  function ratingSortRank(meta) {
    const tags = getTags(meta);
    if (!tags.length) return 50;
    const scoreTags = tags.filter((id) => SCORE_TAG_SET.has(id));
    if (scoreTags.length) {
      return Math.min(...scoreTags.map((id) => RATING_BY_ID[id].rank));
    }
    return Math.min(...tags.map((id) => RATING_BY_ID[id].rank));
  }

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) =>
    String(s ?? "").normalize("NFKC").toLowerCase().replace(/[\s・･\-ー〜～]/g, "");

  let allDramas = [];
  let byId = new Map();
  let shown = [];
  const listeners = [];

  // 持久化狀態：order(id 陣列)、meta({ [id]: { rating, note } })、custom({ [id]: dramaObj })
  let state = { order: [], meta: {}, custom: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (Array.isArray(raw.order)) state.order = raw.order;
    if (raw.meta && typeof raw.meta === "object") state.meta = raw.meta;
    if (raw.custom && typeof raw.custom === "object") state.custom = raw.custom;
  } catch { /* ignore */ }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch { /* ignore */ }
    listeners.forEach((fn) => fn());
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function getDrama(id) {
    return byId.get(id) || state.custom[id] || null;
  }

  function pickedList() {
    return state.order.map((id) => getDrama(id)).filter(Boolean);
  }

  function displayTitle(d) {
    return d.zh || d.t;
  }

  function timeKey(d) {
    const si = SEASON_ORDER.indexOf(d.s);
    return `${String(d.y || 0).padStart(4, "0")}${si < 0 ? 9 : si}${d.date || "9999-99-99"}`;
  }

  // Filter state
  const filters = {
    y: new Set(),
    s: new Set(),
    type: new Set(),
    sg: new Set(),
    day: new Set(),
    band: new Set(),
  };

  function rebuildIndex(items) {
    allDramas = items.slice().sort(
      (a, b) =>
        b.y - a.y ||
        SEASON_ORDER.indexOf(b.s) - SEASON_ORDER.indexOf(a.s) ||
        (a.date || "9999").localeCompare(b.date || "9999") ||
        a.t.localeCompare(b.t)
    );
    allDramas.forEach((d) => {
      d._search = norm([d.zh, d.t, d.lead, d.cast, d.st].join(" "));
    });
    byId = new Map(allDramas.map((d) => [d.id, d]));

    // 更新副標題年份範圍
    const years = [...new Set(allDramas.map((d) => d.y).filter(Boolean))].sort((a, b) => a - b);
    const range = years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : (years[0] || "");
    $("subtitle").textContent = `${range ? range + " · " : ""}共 ${allDramas.length} 部日劇 · 勾選看過的作品，自由排序、寫評價並輸出 SNS 圖／文字／CSV`;

    buildFilterUI();
    renderList();
    renderSidebar();
  }

  function buildFilterUI() {
    const uniq = (field) => [...new Set(allDramas.map((d) => d[field]).filter(Boolean))];
    const tally = (field, v) => allDramas.filter((d) => d[field] === v).length;

    const options = {
      y: uniq("y").sort((a, b) => b - a),
      s: SEASON_ORDER.filter((s) => allDramas.some((d) => d.s === s)),
      type: TYPE_ORDER.filter((t) => allDramas.some((d) => d.type === t)),
      sg: uniq("sg").sort((a, b) => tally("sg", b) - tally("sg", a)),
      day: DAY_ORDER.filter((day) => allDramas.some((d) => d.day === day)),
      band: BAND_ORDER.filter((b) => allDramas.some((d) => d.band === b)),
    };

    document.querySelectorAll(".chips").forEach((box) => {
      const name = box.dataset.filter;
      box.innerHTML = options[name]
        .map((v) => {
          const val = name === "y" ? Number(v) : v;
          const on = filters[name].has(val);
          return `<button type="button" aria-pressed="${on}" data-value="${esc(v)}">${esc(v)}</button>`;
        })
        .join("");
    });

    document.querySelectorAll(".selects select").forEach((sel) => {
      const name = sel.dataset.filter;
      const cur = [...filters[name]][0] || "";
      sel.innerHTML =
        `<option value="">全部</option>` +
        options[name].map((v) => `<option value="${esc(v)}"${cur === v ? " selected" : ""}>${esc(v)}</option>`).join("");
    });
  }

  function updateFilterToggleBadge() {
    const activeCount = Object.values(filters).reduce((acc, s) => acc + s.size, 0);
    $("filterToggle").textContent = activeCount ? `篩選條件 (${activeCount})` : "篩選條件";
  }

  function renderList() {
    updateFilterToggleBadge();
    const words = $("q").value.split(/\s+/).map(norm).filter(Boolean);
    shown = allDramas.filter(
      (d) =>
        Object.entries(filters).every(([k, set]) => !set.size || set.has(d[k])) &&
        words.every((w) => d._search.includes(w))
    );

    const pickedSet = new Set(state.order);
    let lastGroup = "";
    const html = [];

    for (const d of shown) {
      const group = `${d.y} ${SEASON_LABELS[d.s] || d.s}`;
      if (group !== lastGroup) {
        html.push(`<li class="group-head">${esc(group)}</li>`);
        lastGroup = group;
      }
      const checked = pickedSet.has(d.id);
      const origHtml = d.zh && d.t && d.zh !== d.t ? `<span class="orig">${esc(d.t)}</span>` : "";
      const castText = d.lead
        ? `<div class="drama-cast"><span class="lead-tag">主演</span>${esc(d.lead)}</div>`
        : d.cast
        ? `<div class="drama-cast"><span class="lead-tag">出演</span>${esc(d.cast.split("、").slice(0, 4).join("、"))}</div>`
        : "";
      const tempBadge = d.zt ? `<span class="tag temp">暫譯</span>` : "";
      const metaParts = [d.st, d.slot, d.date ? `${d.date} 開播` : ""].filter(Boolean).map(esc).join(" · ");

      html.push(
        `<li><label class="drama-item${checked ? " picked-row" : ""}">` +
          `<input type="checkbox" data-id="${d.id}"${checked ? " checked" : ""}>` +
          `<div class="drama-info">` +
            `<div class="drama-title">${esc(displayTitle(d))}${origHtml}</div>` +
            castText +
            `<div class="drama-meta"><span class="tag">${esc(d.type)}</span>${tempBadge}<span>${metaParts}</span></div>` +
          `</div>` +
        `</label></li>`
      );
    }

    $("dramaList").innerHTML = html.join("") || `<li class="empty-state">沒有符合條件的日劇，試著放寬篩選條件看看。</li>`;
    $("count").textContent = `符合 ${shown.length} 部 ／ 共 ${allDramas.length} 部`;
  }

  function renderSidebar() {
    const items = pickedList();
    document.querySelectorAll(".picked").forEach((el) => {
      el.textContent = items.length;
    });

    if (!items.length) {
      $("sidebarList").innerHTML = `<p class="hint">從左邊勾選你看過的日劇，就會出現在這裡。</p>`;
    } else {
      $("sidebarList").innerHTML = items
        .map((d) => {
          const m = state.meta[d.id] || {};
          const rObj = m.rating ? RATING_BY_ID[m.rating] : null;
          const rStr = rObj ? ` · ${rObj.emoji}${rObj.label}` : "";
          return (
            `<div class="side-row">` +
              `<div class="side-row-text">` +
                `<div class="side-row-title">${esc(displayTitle(d))}</div>` +
                `<div class="side-row-sub">${d.y} ${esc(d.s)}${d.lead ? " · " + esc(d.lead) : ""}${esc(rStr)}</div>` +
              `</div>` +
              `<button type="button" class="icon-btn" data-remove="${d.id}" aria-label="移除 ${esc(displayTitle(d))}">✕</button>` +
            `</div>`
          );
        })
        .join("");
    }

    // 同步左側 checkbox 樣式
    const pickedSet = new Set(state.order);
    $("dramaList").querySelectorAll('input[type="checkbox"]').forEach((box) => {
      const on = pickedSet.has(box.dataset.id);
      box.checked = on;
      box.closest(".drama-item")?.classList.toggle("picked-row", on);
    });
  }

  // Navigation between Pick & Output views
  function syncView() {
    const isOutput = location.hash === "#output";
    $("pickView").hidden = isOutput;
    $("outputView").hidden = !isOutput;
    const nav = $("navBtn");
    if (isOutput) {
      nav.innerHTML = `← 回去挑日劇`;
      nav.className = "btn ghost";
    } else {
      nav.innerHTML = `整理與輸出 <span class="badge picked">${pickedList().length}</span> →`;
      nav.className = "btn primary";
    }
    if (isOutput && window.OutputView) window.OutputView.render();
  }

  // Event bindings
  document.querySelectorAll(".chips").forEach((box) => {
    box.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const name = box.dataset.filter;
      const val = name === "y" ? Number(btn.dataset.value) : btn.dataset.value;
      const on = !filters[name].has(val);
      on ? filters[name].add(val) : filters[name].delete(val);
      btn.setAttribute("aria-pressed", String(on));
      renderList();
    });
  });

  document.querySelectorAll(".selects select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const name = sel.dataset.filter;
      filters[name] = new Set(sel.value ? [sel.value] : []);
      renderList();
    });
  });

  $("q").addEventListener("input", renderList);

  $("filterToggle").addEventListener("click", (e) => {
    const open = document.querySelector(".filter-card").classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });

  $("resetFilters").addEventListener("click", () => {
    $("q").value = "";
    Object.values(filters).forEach((s) => s.clear());
    buildFilterUI();
    renderList();
  });

  $("dramaList").addEventListener("change", (e) => {
    if (e.target.type !== "checkbox") return;
    const id = e.target.dataset.id;
    if (e.target.checked) window.App.add([id]);
    else window.App.remove([id]);
  });

  $("sidebarList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove]");
    if (btn) window.App.remove([btn.dataset.remove]);
  });

  $("checkAll").addEventListener("click", () => window.App.add(shown.map((d) => d.id)));
  $("uncheckAll").addEventListener("click", () => window.App.remove(shown.map((d) => d.id)));

  $("brandLink").addEventListener("click", (e) => {
    e.preventDefault();
    if (location.hash) {
      location.hash = "";
    } else {
      syncView();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("navBtn").addEventListener("click", () => {
    location.hash = location.hash === "#output" ? "" : "#output";
  });
  $("goOutputSide").addEventListener("click", () => { location.hash = "#output"; });
  $("goOutputDock").addEventListener("click", () => { location.hash = "#output"; });
  window.addEventListener("hashchange", syncView);

  // Manual CSV upload (merges into current list)
  $("csvUpload").addEventListener("change", async (e) => {
    const files = [...(e.target.files || [])];
    if (!files.length) return;
    const merged = [...allDramas];
    const seen = new Set(merged.map((d) => d.id));
    let added = 0;
    for (const file of files) {
      const text = await file.text();
      const parsed = window.DataLoader.parseRecordsFromCsvText(text);
      for (const item of parsed) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
          added++;
        }
      }
    }
    rebuildIndex(merged);
    showToast(`已載入 ${files.length} 個 CSV（新增 ${added} 部）`);
    e.target.value = "";
  });

  // Public API for output.js & templates.js
  window.App = {
    RATINGS,
    RATING_BY_ID,
    getTags,
    ratingSortRank,
    SEASON_ORDER,
    $,
    esc,
    displayTitle,
    timeKey,
    showToast,
    list: pickedList,
    getMeta(id) {
      const m = state.meta[id];
      if (!m) return { ratings: [], note: "" };
      return { ratings: getTags(m), note: m.note || "" };
    },
    setMeta(id, patch) {
      const cur = state.meta[id] || {};
      const next = { ratings: getTags(cur), note: cur.note || "", ...patch };
      delete next.rating;
      state.meta[id] = next;
      saveState();
    },
    add(ids) {
      const set = new Set(state.order);
      for (const id of ids) {
        if (!set.has(id)) {
          state.order.push(id);
          set.add(id);
        }
      }
      saveState();
    },
    remove(ids) {
      const drop = new Set(ids);
      state.order = state.order.filter((id) => !drop.has(id));
      saveState();
    },
    setOrder(ids) {
      state.order = [...ids];
      saveState();
    },
    clearAll() {
      state.order = [];
      saveState();
    },
    addCustom({ zh, orig, y, s, lead }) {
      const id = "custom_" + Date.now().toString(36);
      state.custom[id] = {
        id,
        y: Number(y) || new Date().getFullYear(),
        s: s || "不分季",
        t: orig || zh,
        zh,
        zhSrc: "自訂",
        zt: false,
        lead: lead || "",
        cast: lead || "",
        st: "",
        sg: "",
        slot: "",
        day: "",
        band: "",
        type: "自訂",
        date: "",
        url: "",
      };
      state.order.push(id);
      saveState();
      return id;
    },
    onChange(fn) {
      listeners.push(fn);
    },
  };

  window.App.onChange(renderSidebar);

  // Boot
  (async () => {
    const { items, mode, loadedFiles } = await window.DataLoader.loadAll();
    rebuildIndex(items);
    syncView();
    if (!items.length) {
      showToast("尚未載入資料，可點右上角「＋ 載入 CSV」匯入");
    } else if (mode === "direct-csv") {
      console.info("Loaded CSV directly:", loadedFiles);
    }
  })();
})();
