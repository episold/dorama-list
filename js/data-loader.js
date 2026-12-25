// 直讀 output/manifest.json 與 output/*_enriched.csv（支援 file:// fallback 與手動上傳 CSV）
window.DataLoader = (() => {
  const STATIONS = [
    [/WOWOW/i, "WOWOW"],
    [/Netflix/i, "Netflix"],
    [/Amazon|Prime/i, "Prime Video"],
    [/Disney/i, "Disney+"],
    [/FOD/i, "FOD"],
    [/Hulu/i, "Hulu"],
    [/U-NEXT/i, "U-NEXT"],
    [/ABEMA/i, "ABEMA"],
    [/TVer/i, "TVer"],
    [/DMM\s*TV/i, "DMM TV"],
    [/Lemino|TELASA|Paravi|YouTube|TikTok/i, "其他串流"],
    [/NHK.*BS|BS.*NHK/i, "NHK BS"],
    [/NHK/i, "NHK"],
    [/BS-TBS|BS日テレ|BS朝日|BSテレ東|BSフジ|BS11|BS12|BS松竹|BS10/i, "民放 BS"],
    [/TOKYO\s*MX|tvk|テレビ神奈川|テレ玉|チバテレ|サンテレビ|KBS京都/i, "獨立局"],
    [/日本テレビ|日テレ/i, "日本テレビ"],
    [/テレビ朝日|テレ朝/i, "テレビ朝日"],
    [/テレビ東京|テレ東/i, "テレビ東京"],
    [/フジテレビ/i, "フジテレビ"],
    [/TBS/i, "TBS"],
    [/関西テレビ|カンテレ/i, "関西テレビ"],
    [/読売テレビ|讀賣電視台|ytv/i, "読売テレビ"],
    [/MBS|毎日放送/i, "MBS"],
    [/朝日放送|ABC/i, "ABC"],
    [/テレビ大阪/i, "テレビ大阪"],
    [/東海テレビ/i, "東海テレビ"],
    [/中京テレビ/i, "中京テレビ"],
    [/CBC/i, "CBC"],
    [/テレビ愛知/i, "テレビ愛知"],
    [/北海道テレビ|HTB/i, "北海道テレビ"],
  ];

  const DAY_MAP = {
    "週一": "週一", "月": "週一",
    "週二": "週二", "火": "週二",
    "週三": "週三", "水": "週三",
    "週四": "週四", "木": "週四",
    "週五": "週五", "金": "週五",
    "週六": "週六", "土": "週六",
    "週日": "週日", "日": "週日",
  };

  function parseCSV(text) {
    const clean = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r") {
        // ignore CR, handle on LF
      } else if (ch === "\n") {
        row.push(field);
        if (row.some((cell) => cell.trim() !== "")) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
    }
    if (!rows.length) return [];

    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((cols) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = (cols[idx] || "").trim();
      });
      return obj;
    });
  }

  function stationGroup(raw) {
    const text = (raw || "").normalize("NFKC").trim();
    if (!text) return "未定";
    const first = text.split(/[、,/]/)[0];
    for (const part of [first, text]) {
      for (const [re, name] of STATIONS) {
        if (re.test(part)) return name;
      }
    }
    return "其他";
  }

  function parseSlot(raw) {
    const text = (raw || "").normalize("NFKC").trim();
    if (!text) return { day: "", band: "" };

    let day = "";
    const dm = text.match(/週[一二三四五六日]|[月火水木金土日](?=曜|\s)/);
    if (dm) day = DAY_MAP[dm[0]] || "";

    let band = "";
    const hm = text.match(/(\d{1,2})[:時](\d{2})/);
    if (hm) {
      const h = parseInt(hm[1], 10);
      if (h >= 24 || h < 4) band = "深夜 (0–4時)";
      else if (h === 23) band = "23時台";
      else if (h === 22) band = "22時台";
      else if (h >= 19 && h <= 21) band = "19–21時";
      else band = "白天 (4–18時)";
    }
    return { day, band };
  }

  function hashId(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "d_" + (h >>> 0).toString(36);
  }

  function normalizeRecord(r) {
    let y = parseInt(r["年份"], 10) || 0;
    const orig = r["劇名原文"] || "";
    const zh = r["劇名中文"] || "";
    const slot = r["時段"] || "";
    const { day, band } = parseSlot(slot);
    const s = ["冬", "春", "夏", "秋", "不分季"].includes(r["季節"]) ? r["季節"] : "不分季";
    const date = r["首播日"] || "";
    const decMatch = date.match(/^(\d{4})-12-/);
    if (s === "冬" && decMatch && y === parseInt(decMatch[1], 10)) {
      y += 1;
    }
    const type = r["類型"] || "未分類";
    return {
      id: hashId(`${y}|${orig}|${date}`),
      y,
      s,
      t: orig,
      zh,
      zhSrc: r["譯名來源"] || "",
      zt: r["是否暫譯"] === "是",
      lead: r["主演"] || "",
      cast: r["主要演員"] || "",
      st: r["電視台"] || "",
      sg: stationGroup(r["電視台"]),
      slot,
      day,
      band,
      type,
      date,
      url: (r["來源連結"] || "").split("|")[0].trim(),
    };
  }

  function parseRecordsFromCsvText(text) {
    return parseCSV(text)
      .filter((r) => (r["劇名原文"] || r["劇名中文"]))
      .map(normalizeRecord);
  }

  async function loadAll() {
    const all = [];
    const seen = new Set();
    let mode = "direct-csv";
    const loadedFiles = [];

    const addItems = (items) => {
      for (const item of items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          all.push(item);
        }
      }
    };

    const loadFallbackBundle = () =>
      new Promise((resolve) => {
        if (window.__CSV_BUNDLE__) {
          resolve(window.__CSV_BUNDLE__);
          return;
        }
        const script = document.createElement("script");
        script.src = "data/bundle.js";
        script.onload = () => resolve(window.__CSV_BUNDLE__ || {});
        script.onerror = () => resolve({});
        document.head.appendChild(script);
      });

    // 1. 優先直接透過 fetch 並行讀取 output/manifest.json + output/*_enriched.csv
    //    （線上版不再預載 data/bundle.js，省去雙倍頻寬）
    try {
      const mRes = await fetch("output/manifest.json", { cache: "no-cache" });
      if (!mRes.ok) throw new Error("manifest not ok");
      const manifest = await mRes.json();
      const files = Array.isArray(manifest.files) ? manifest.files : [];
      const versions = manifest.versions && typeof manifest.versions === "object" ? manifest.versions : {};
      const results = await Promise.all(
        files.map(async (rel) => {
          const v = versions[rel];
          const url = v ? `${rel}?v=${encodeURIComponent(v)}` : rel;
          const res = await fetch(url);
          if (!res.ok) return null;
          return { rel, text: await res.text() };
        })
      );
      for (const entry of results) {
        if (entry) {
          addItems(parseRecordsFromCsvText(entry.text));
          loadedFiles.push(entry.rel);
        }
      }
    } catch {
      // 2. 若在 file:// 下 fetch 被 CORS 阻擋，才動態載入 data/bundle.js
      mode = "bundle-fallback";
      const bundle = await loadFallbackBundle();
      for (const [name, text] of Object.entries(bundle)) {
        addItems(parseRecordsFromCsvText(text));
        loadedFiles.push(name);
      }
    }

    return { items: all, mode, loadedFiles };
  }

  return { loadAll, parseRecordsFromCsvText, stationGroup, parseSlot, hashId };
})();
