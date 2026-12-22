// 3 套全新原創 SNS 高解析圖片模板（1080 × 1350，4:5 IG / Threads 黃金比例）
window.SnsTemplates = (() => {
  const W = 1080;
  const H = 1350;
  const FONT = '"PingFang TC", "Noto Sans TC", "Hiragino Sans", "Microsoft JhengHei", -apple-system, sans-serif';
  const SERIF = '"Hiragino Mincho ProN", "Noto Serif TC", "Songti TC", Georgia, serif';

  const RATING_COLORS = {
    love:    { bg: "#FDE8E8", fg: "#B91C1C", darkBg: "rgba(244,63,94,0.22)",  darkFg: "#FDA4AF" },
    good:    { bg: "#FEF3C7", fg: "#B45309", darkBg: "rgba(245,158,11,0.22)", darkFg: "#FCD34D" },
    ok:      { bg: "#E0F2FE", fg: "#0369A1", darkBg: "rgba(56,189,248,0.22)", darkFg: "#7DD3FC" },
    meh:     { bg: "#F3F4F6", fg: "#4B5563", darkBg: "rgba(156,163,175,0.22)", darkFg: "#D1D5DB" },
    drop:    { bg: "#EDE9FE", fg: "#6D28D9", darkBg: "rgba(167,139,250,0.22)", darkFg: "#C4B5FD" },
    rewatch: { bg: "#DCFCE7", fg: "#15803D", darkBg: "rgba(34,197,94,0.22)",  darkFg: "#86EFAC" },
    ongoing: { bg: "#E0E7FF", fg: "#4338CA", darkBg: "rgba(129,140,248,0.24)", darkFg: "#C7D2FE" },
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const SITE_NAME = "日劇清單產生器";
  const SITE_URL = "https://episold.github.io/dorama-list/";

  // Draw small two-line credit watermark (name + URL) at bottom-left corner
  function drawCredit(ctx, x, baseY, color, nameSize = 16, urlSize = 13, gap = 17, urlColor = null) {
    ctx.fillStyle = color;
    ctx.font = `600 ${nameSize}px ${FONT}`;
    ctx.fillText(SITE_NAME, x, baseY - gap);
    ctx.fillStyle = urlColor || color;
    ctx.font = `500 ${urlSize}px ${FONT}`;
    ctx.fillText(SITE_URL, x, baseY);
  }

  function truncate(ctx, text, maxW) {
    if (!text) return "";
    if (ctx.measureText(text).width <= maxW) return text;
    let lo = 0, hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(text.slice(0, mid) + "…").width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return text.slice(0, lo) + "…";
  }

  function formatItemMeta(item, opts) {
    const parts = [`${item.y || ""} ${item.s || ""}`.trim()];
    if (item.st) parts.push(item.st);
    if (opts.showLead && item.lead) parts.push(`主演：${item.lead}`);
    return parts.filter(Boolean).join(" · ");
  }

  function getMetaTags(meta) {
    return window.App.getTags ? window.App.getTags(meta) : [];
  }

  // Draw one or more tag pills right-aligned at rightX; returns total width consumed
  function drawTagPills(ctx, tags, { rightX, topY, h, fontSize, padX = 10, gap = 6, dark = false, border = false, maxW = 360 }) {
    if (!tags || !tags.length) return 0;
    ctx.font = `700 ${fontSize}px ${FONT}`;

    // Build label pills; if total width exceeds maxW, compact later pills to emoji-only
    const items = tags.map((id) => {
      const r = window.App.RATING_BY_ID[id];
      const full = `${r.emoji} ${r.label}`;
      return { id, emoji: r.emoji, text: full, w: ctx.measureText(full).width + padX * 2 };
    });

    const totalOf = (arr) => arr.reduce((s, it) => s + it.w, 0) + gap * Math.max(arr.length - 1, 0);
    if (totalOf(items) > maxW) {
      for (let i = items.length - 1; i >= 0 && totalOf(items) > maxW; i--) {
        items[i].text = items[i].emoji;
        items[i].w = ctx.measureText(items[i].emoji).width + padX * 1.4;
      }
    }

    let cursorX = rightX;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const bx = cursorX - it.w;
      const rc = RATING_COLORS[it.id] || RATING_COLORS.ok;
      ctx.fillStyle = dark ? rc.darkBg : rc.bg;
      roundRect(ctx, bx, topY, it.w, h, h / 2);
      ctx.fill();
      if (border) {
        ctx.strokeStyle = dark ? rc.darkFg : rc.fg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = dark ? rc.darkFg : rc.fg;
      const tw = ctx.measureText(it.text).width;
      ctx.fillText(it.text, bx + (it.w - tw) / 2, topY + h * 0.72);
      cursorX = bx - gap;
    }
    return rightX - (cursorX + gap);
  }

  function perPageFor(tpl, opts) {
    if (tpl === "compact_dark") return opts.showOrig ? 16 : 20;
    if (tpl === "compact_grid") return opts.showOrig ? 14 : 16;
    if (tpl === "compact_list") return opts.showOrig ? 12 : 14;
    if (tpl === "ticket") return opts.showOrig ? 6 : 7;
    if (tpl === "midnight") return opts.showOrig ? 6 : 7;
    return opts.showOrig ? 7 : 8; // editorial
  }

  function paginate(items, tpl, opts) {
    const size = perPageFor(tpl, opts);
    if (!items.length) return [[]];
    const pages = [];
    for (let i = 0; i < items.length; i += size) {
      pages.push(items.slice(i, i + size));
    }
    return pages;
  }

  function getScale(opts) {
    const raw = Number(opts && opts.fontScale);
    return Number.isFinite(raw) && raw > 0 ? Math.max(0.8, Math.min(1.3, raw)) : 1;
  }

  function fitStack(capH, gaps, maxBoxH) {
    const rawTotal = capH + gaps.reduce((a, b) => a + b, 0);
    if (rawTotal <= maxBoxH || rawTotal <= 0) {
      return { capH, gaps, total: rawTotal };
    }
    const k = maxBoxH / rawTotal;
    const fittedGaps = gaps.map((g) => Math.round(g * k));
    const fittedCap = Math.round(capH * k);
    return { capH: fittedCap, gaps: fittedGaps, total: fittedCap + fittedGaps.reduce((a, b) => a + b, 0) };
  }

  // =========================================================================
  // Template 1: 雜誌特輯（Editorial Magazine）
  // 暖象牙紙底、墨黑排版、朱紅重點線與編號，清爽耐看像日系生活誌
  // =========================================================================
  function drawEditorial(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    // Background
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, W, H);

    // Subtle top vermilion bar
    ctx.fillStyle = "#C83E2B";
    ctx.fillRect(0, 0, W, 14);

    // Outer hairline frame
    ctx.strokeStyle = "#E5DED2";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 46, W - 84, H - 92);

    // Header
    const padX = 76;
    ctx.fillStyle = "#C83E2B";
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`J-DRAMA ARCHIVE  ·  TOTAL ${totalCount}`, padX, 108);

    ctx.fillStyle = "#1B1A18";
    ctx.font = `800 ${hfs(56)}px ${SERIF}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    if (subheading) {
      ctx.fillStyle = "#6E6960";
      ctx.font = `500 ${hfs(24)}px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 218);
    }

    // Double editorial rule
    const ruleY = subheading ? 244 : 210;
    ctx.fillStyle = "#1B1A18";
    ctx.fillRect(padX, ruleY, W - padX * 2, 3);
    ctx.fillStyle = "#D9D1C3";
    ctx.fillRect(padX, ruleY + 8, W - padX * 2, 1);

    // Items
    const listTop = ruleY + 26;
    const listBottom = H - 102;
    const rowH = Math.min(132, (listBottom - listTop) / Math.max(pageItems.length, 1));

    if (!pageItems.length) {
      ctx.fillStyle = "#8C867B";
      ctx.font = `500 30px ${FONT}`;
      ctx.fillText("清單目前是空的，請先挑選日劇", padX, listTop + 80);
    }

    pageItems.forEach((item, i) => {
      const y = listTop + i * rowH;
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";
      const hasOrig = Boolean(opts.showOrig && item.zh && item.t && item.zh !== item.t);

      // Vertically center the row content block inside rowH
      const rawGaps = hasOrig ? [fs(32), fs(30)] : [fs(36)];
      const stack = fitStack(fs(34), rawGaps, rowH - 14);
      const topBase = y + Math.round((rowH - 12 - stack.total) / 2) + stack.capH;

      // Number column
      ctx.fillStyle = "#C83E2B";
      ctx.font = `700 ${fs(36)}px ${SERIF}`;
      ctx.fillText(num, padX, topBase);

      // Right rating pills
      const pillH = Math.min(Math.round(42 * sc), Math.max(32, Math.floor(rowH * 0.42)));
      const badgeW = drawTagPills(ctx, tags, {
        rightX: W - padX,
        topY: topBase - Math.round(pillH * 0.76),
        h: pillH,
        fontSize: fs(tags.length > 1 ? 22 : 25),
        padX: Math.round((tags.length > 1 ? 13 : 16) * Math.min(sc, 1.15)),
        gap: 8,
        maxW: 440,
      });

      // Main title
      const textX = padX + Math.round(68 * Math.max(1, sc * 0.95));
      const maxTitleW = W - padX - textX - (badgeW ? badgeW + 18 : 0);
      ctx.fillStyle = "#1B1A18";
      ctx.font = `700 ${fs(38)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxTitleW), textX, topBase);

      // Optional original title
      let curY = topBase;
      if (hasOrig) {
        curY += stack.gaps[0];
        ctx.fillStyle = "#8A8479";
        ctx.font = `400 ${fs(24)}px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, W - padX - textX), textX, curY);
        curY += stack.gaps[1];
      } else {
        curY += stack.gaps[0];
      }

      // Metadata line
      ctx.fillStyle = "#5F5A52";
      ctx.font = `500 ${fs(26)}px ${FONT}`;
      const metaLine = formatItemMeta(item, opts) + (note ? `  ｜  「${note}」` : "");
      ctx.fillText(truncate(ctx, metaLine, W - padX - textX), textX, curY);

      // Row divider
      if (i < pageItems.length - 1) {
        ctx.strokeStyle = "#E6DFD3";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, y + rowH - 8);
        ctx.lineTo(W - padX, y + rowH - 8);
        ctx.stroke();
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 62, "#8A8479", 18, 14, 19, "#9C9589");
    ctx.fillStyle = "#8A8479";
    ctx.font = `600 20px ${FONT}`;
    const pageStr = `${String(pageIdx + 1).padStart(2, "0")} / ${String(pageCount).padStart(2, "0")}`;
    const pw = ctx.measureText(pageStr).width;
    ctx.fillText(pageStr, W - padX - pw, H - 68);
  }

  // =========================================================================
  // Template 2: 票根手帳（Ticket Stub / Stamp）
  // 復古戲院票根＋齒孔邊框＋深靛藍與琥珀金配色＋集章風評價
  // =========================================================================
  function drawTicket(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    // Warm kraft paper base
    ctx.fillStyle = "#EAE2D3";
    ctx.fillRect(0, 0, W, H);

    // Main ticket sheet
    const tx = 48, ty = 48, tw = W - 96, th = H - 96;
    ctx.fillStyle = "#FBF8F1";
    roundRect(ctx, tx, ty, tw, th, 24);
    ctx.fill();

    // Ticket notches left & right at header divider
    const stubY = 248;
    ctx.fillStyle = "#EAE2D3";
    ctx.beginPath();
    ctx.arc(tx, stubY, 26, 0, Math.PI * 2);
    ctx.arc(tx + tw, stubY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Dashed perforation line
    ctx.save();
    ctx.strokeStyle = "#CBBFA9";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(tx + 36, stubY);
    ctx.lineTo(tx + tw - 36, stubY);
    ctx.stroke();
    ctx.restore();

    // Header band inside ticket
    const padX = 88;
    ctx.fillStyle = "#1E3A5F";
    roundRect(ctx, padX, 82, 236, 36, 6);
    ctx.fill();
    ctx.fillStyle = "#FBF8F1";
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText("ADMIT ONE · DRAMA", padX + 16, 107);

    // Serial number top-right
    const serial = `NO.${String(totalCount).padStart(3, "0")}  P.${pageIdx + 1}/${pageCount}`;
    ctx.fillStyle = "#B87D2B";
    ctx.font = `700 22px monospace`;
    const sw = ctx.measureText(serial).width;
    ctx.fillText(serial, W - padX - sw, 108);

    ctx.fillStyle = "#1E3A5F";
    ctx.font = `800 ${hfs(50)}px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    ctx.fillStyle = "#7D6F5B";
    ctx.font = `500 ${hfs(23)}px ${FONT}`;
    ctx.fillText(
      truncate(ctx, subheading || `共收錄 ${totalCount} 部觀劇票根`, W - padX * 2),
      padX,
      218
    );

    // Ticket items as individual stub cards
    const startY = stubY + 34;
    const availH = H - 120 - startY;
    const gap = 14;
    const cardH = Math.min(132, (availH - gap * Math.max(pageItems.length - 1, 0)) / Math.max(pageItems.length, 1));

    pageItems.forEach((item, i) => {
      const y = startY + i * (cardH + gap);
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Card container
      ctx.fillStyle = "#F4EFE4";
      roundRect(ctx, padX, y, W - padX * 2, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = "#DED4C1";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left indigo stub strip
      ctx.fillStyle = "#1E3A5F";
      roundRect(ctx, padX, y, 66, cardH, 14);
      ctx.fill();
      ctx.fillRect(padX + 52, y, 14, cardH);

      ctx.fillStyle = "#FBF8F1";
      ctx.font = `700 ${fs(30)}px monospace`;
      const nw = ctx.measureText(num).width;
      ctx.fillText(num, padX + (66 - nw) / 2, y + cardH / 2 + Math.round(10 * sc));

      // Stamp ratings on right
      let stampSpace = 0;
      if (tags.length === 1) {
        const id = tags[0];
        const r = window.App.RATING_BY_ID[id];
        const badge = `${r.emoji} ${r.label}`;
        ctx.save();
        ctx.font = `700 ${fs(25)}px ${FONT}`;
        const bw = ctx.measureText(badge).width + 30;
        const bh = Math.min(Math.round(48 * sc), Math.floor(cardH * 0.56));
        stampSpace = bw + 20;
        const cx = W - padX - 18 - bw / 2;
        const cy = y + cardH / 2;
        ctx.translate(cx, cy);
        ctx.rotate(-0.07);
        const rc = RATING_COLORS[id] || RATING_COLORS.ok;
        ctx.fillStyle = rc.bg;
        roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 9);
        ctx.fill();
        ctx.strokeStyle = rc.fg;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = rc.fg;
        ctx.fillText(badge, -bw / 2 + 15, Math.round(bh * 0.2));
        ctx.restore();
      } else if (tags.length > 1) {
        const pillH = Math.min(Math.round(38 * sc), Math.floor(cardH * 0.42));
        const usedW = drawTagPills(ctx, tags, {
          rightX: W - padX - 16,
          topY: y + 16,
          h: pillH,
          fontSize: fs(21),
          padX: 11,
          gap: 7,
          border: true,
          maxW: 360,
        });
        stampSpace = usedW + 16;
      }

      const cx = padX + 86;
      const maxW = W - padX - 20 - cx - stampSpace;
      const hasOrig = Boolean(opts.showOrig && item.zh && item.t && item.zh !== item.t);

      // Dynamically center lines inside ticket card
      const rawGaps = [];
      if (hasOrig) rawGaps.push(fs(29));
      rawGaps.push(fs(hasOrig ? 31 : 35)); // meta
      if (note) rawGaps.push(fs(31));
      const stack = fitStack(fs(31), rawGaps, cardH - 14);
      let lineY = y + Math.round((cardH - stack.total) / 2) + stack.capH;
      let gi = 0;

      ctx.fillStyle = "#1E293B";
      ctx.font = `700 ${fs(35)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxW), cx, lineY);

      if (hasOrig) {
        lineY += stack.gaps[gi++];
        ctx.fillStyle = "#7C7262";
        ctx.font = `400 ${fs(22)}px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, maxW), cx, lineY);
      }

      lineY += stack.gaps[gi++];
      ctx.fillStyle = "#5B5347";
      ctx.font = `500 ${fs(25)}px ${FONT}`;
      ctx.fillText(truncate(ctx, formatItemMeta(item, opts), maxW), cx, lineY);

      if (note) {
        lineY += stack.gaps[gi++];
        ctx.fillStyle = "#B87D2B";
        ctx.font = `600 ${fs(24)}px ${FONT}`;
        ctx.fillText(truncate(ctx, `✎ ${note}`, maxW), cx, lineY);
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 66, "#8C7F6B", 17, 14, 18, "#9C907C");
  }

  // =========================================================================
  // Template 3: 暗夜霓虹（Midnight Cinema）
  // 深邃影院漸層底＋柔和青金光暈＋半透明卡片，極適合 IG / Threads 深色吸睛
  // =========================================================================
  function drawMidnight(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    // Deep gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0B101B");
    bg.addColorStop(0.55, "#111827");
    bg.addColorStop(1, "#0D1322");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ambient glow top-right (cyan) & bottom-left (amber)
    const g1 = ctx.createRadialGradient(W - 120, 140, 20, W - 120, 140, 420);
    g1.addColorStop(0, "rgba(56, 189, 248, 0.20)");
    g1.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(140, H - 180, 20, 140, H - 180, 400);
    g2.addColorStop(0, "rgba(245, 158, 11, 0.16)");
    g2.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    const padX = 68;

    // Top eyebrow pill
    ctx.fillStyle = "rgba(56, 189, 248, 0.15)";
    roundRect(ctx, padX, 74, 260, 38, 19);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#7DD3FC";
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText(`NOW STREAMING · ${totalCount} 部`, padX + 20, 100);

    // Main title
    ctx.fillStyle = "#F8FAFC";
    ctx.font = `800 ${hfs(54)}px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    if (subheading) {
      ctx.fillStyle = "#94A3B8";
      ctx.font = `500 ${hfs(24)}px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 220);
    }

    // Accent gradient bar
    const barY = subheading ? 244 : 208;
    const barGrad = ctx.createLinearGradient(padX, 0, W - padX, 0);
    barGrad.addColorStop(0, "#38BDF8");
    barGrad.addColorStop(0.6, "#F59E0B");
    barGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = barGrad;
    ctx.fillRect(padX, barY, W - padX * 2, 4);

    // Cards
    const startY = barY + 28;
    const availH = H - 104 - startY;
    const gap = 14;
    const cardH = Math.min(134, (availH - gap * Math.max(pageItems.length - 1, 0)) / Math.max(pageItems.length, 1));

    pageItems.forEach((item, i) => {
      const y = startY + i * (cardH + gap);
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Glass card
      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      roundRect(ctx, padX, y, W - padX * 2, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const hasOrig = Boolean(opts.showOrig && item.zh && item.t && item.zh !== item.t);
      const rawGaps = [];
      if (hasOrig) rawGaps.push(fs(29));
      rawGaps.push(fs(hasOrig ? 31 : 36)); // meta
      if (note) rawGaps.push(fs(31));
      const stack = fitStack(fs(32), rawGaps, cardH - 14);
      let curY = y + Math.round((cardH - stack.total) / 2) + stack.capH;
      let gi = 0;

      // Number glow
      ctx.fillStyle = "#F2C94C";
      ctx.font = `800 ${fs(35)}px ${FONT}`;
      ctx.fillText(num, padX + 24, curY);

      // Right rating pills
      const pillH = Math.min(Math.round(40 * sc), Math.floor(cardH * 0.42));
      const badgeW = drawTagPills(ctx, tags, {
        rightX: W - padX - 22,
        topY: curY - Math.round(pillH * 0.78),
        h: pillH,
        fontSize: fs(tags.length > 1 ? 21 : 24),
        padX: Math.round((tags.length > 1 ? 12 : 15) * Math.min(sc, 1.15)),
        gap: 8,
        dark: true,
        maxW: 410,
      });

      const tx = padX + Math.round(86 * Math.max(1, sc * 0.95));
      const maxTitleW = W - padX - 24 - tx - (badgeW ? badgeW + 16 : 0);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = `700 ${fs(36)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxTitleW), tx, curY);

      if (hasOrig) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#94A3B8";
        ctx.font = `400 ${fs(22)}px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, W - padX - 24 - tx), tx, curY);
      }

      curY += stack.gaps[gi++];
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 ${fs(25)}px ${FONT}`;
      ctx.fillText(truncate(ctx, formatItemMeta(item, opts), W - padX - 24 - tx), tx, curY);

      if (note) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#7DD3FC";
        ctx.font = `600 ${fs(24)}px ${FONT}`;
        ctx.fillText(truncate(ctx, `“${note}”`, W - padX - 24 - tx), tx, curY);
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 42, "#64748B", 17, 14, 19, "#526277");
    ctx.fillStyle = "#64748B";
    ctx.font = `600 20px ${FONT}`;
    const pStr = `${pageIdx + 1} / ${pageCount}`;
    const pw = ctx.measureText(pStr).width;
    ctx.fillText(pStr, W - padX - pw, H - 48);
  }

  // =========================================================================
  // Template 4: 雙欄圖鑑（Compact 2-Column Grid — 每張 10–12 部）
  // 清爽卡片格線，兩欄並排，一次展示大量劇目同時保留評價與短評
  // =========================================================================
  function drawCompactGrid(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    ctx.fillStyle = "#F4F6F9";
    ctx.fillRect(0, 0, W, H);

    // Top accent strip
    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, "#1E293B");
    topGrad.addColorStop(0.65, "#334155");
    topGrad.addColorStop(1, "#C83E2B");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 12);

    const padX = 52;
    // Header
    ctx.fillStyle = "#111827";
    ctx.font = `800 ${hfs(44)}px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2 - 190), padX, 88);

    // Count pill on top-right
    const countTxt = `共 ${totalCount} 部`;
    ctx.font = `700 22px ${FONT}`;
    const cw = ctx.measureText(countTxt).width + 34;
    ctx.fillStyle = "#1E293B";
    roundRect(ctx, W - padX - cw, 52, cw, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(countTxt, W - padX - cw + 17, 79);

    if (subheading) {
      ctx.fillStyle = "#64748B";
      ctx.font = `500 22px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 124);
    }

    const cols = 2;
    const rows = opts.showOrig ? 7 : 8;
    const gridTop = subheading ? 138 : 112;
    const gridBottom = H - 60;
    const colGap = 16;
    const rowGap = 12;
    const cardW = (W - padX * 2 - colGap) / cols;
    const cardH = (gridBottom - gridTop - rowGap * (rows - 1)) / rows;

    pageItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = padX + col * (cardW + colGap);
      const y = gridTop + row * (cardH + rowGap);
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Card surface
      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, x, y, cardW, cardH, 13);
      ctx.fill();
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Left subtle accent bar
      ctx.fillStyle = tags.includes("love") ? "#E11D48" : "#334155";
      roundRect(ctx, x, y + 12, 5, cardH - 24, 2.5);
      ctx.fill();

      const innerX = x + 18;
      const innerW = cardW - 32;
      const hasOrig = Boolean(opts.showOrig && item.zh && item.t && item.zh !== item.t);
      const subParts = [];
      if (item.st) subParts.push(item.st);
      if (opts.showLead && item.lead) subParts.push(item.lead);
      const subText = subParts.join(" · ");

      // Compute exact vertical stack height so card has balanced padding
      const rawGaps = [fs(36)]; // top-meta -> title
      if (hasOrig) rawGaps.push(fs(25));
      if (subText) rawGaps.push(fs(30));
      if (note) rawGaps.push(fs(27));
      const stack = fitStack(fs(22), rawGaps, cardH - 12);
      let curY = y + Math.round((cardH - stack.total) / 2) + stack.capH;
      let gi = 0;

      // Row 1: Number + Year/Season + Rating pills
      ctx.fillStyle = "#C83E2B";
      ctx.font = `800 ${fs(23)}px ${FONT}`;
      ctx.fillText(num, innerX, curY);

      const ys = `${item.y || ""} ${item.s || ""}`.trim();
      ctx.fillStyle = "#64748B";
      ctx.font = `600 ${fs(21)}px ${FONT}`;
      ctx.fillText(ys, innerX + Math.round(36 * Math.max(1, sc)), curY - 1);

      const pillH = Math.min(Math.round(30 * sc), Math.floor(cardH * 0.3));
      drawTagPills(ctx, tags, {
        rightX: x + cardW - 12,
        topY: curY - Math.round(pillH * 0.77),
        h: pillH,
        fontSize: fs(tags.length > 1 ? 16 : 19),
        padX: tags.length > 1 ? 8 : 11,
        gap: 5,
        maxW: cardW - 165,
      });

      // Row 2: Drama title
      curY += stack.gaps[gi++];
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 ${fs(28)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), innerW), innerX, curY);

      if (hasOrig) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#94A3B8";
        ctx.font = `400 ${fs(19)}px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, innerW), innerX, curY);
      }

      if (subText) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#475569";
        ctx.font = `500 ${fs(22)}px ${FONT}`;
        ctx.fillText(truncate(ctx, subText, innerW), innerX, curY);
      }

      if (note) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#B45309";
        ctx.font = `600 ${fs(20)}px ${FONT}`;
        ctx.fillText(truncate(ctx, `“${note}”`, innerW), innerX, curY);
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 18, "#64748B", 15, 13, 16, "#7B8A9E");
    ctx.fillStyle = "#64748B";
    ctx.font = `600 19px ${FONT}`;
    const pStr = `${pageIdx + 1} / ${pageCount}`;
    const pw = ctx.measureText(pStr).width;
    ctx.fillText(pStr, W - padX - pw, H - 26);
  }

  // =========================================================================
  // Template 5: 精簡清單（Compact Checklist — 每張 12–14 部）
  // 單欄高密度清爽條列，一張可放 14 部，最適合快速分享整季／整年片單
  // =========================================================================
  function drawCompactList(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    // Subtle paper border
    ctx.strokeStyle = "#E5E0D6";
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    const padX = 58;
    // Compact header
    ctx.fillStyle = "#1B1A18";
    ctx.font = `800 ${hfs(42)}px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2 - 180), padX, 94);

    const metaTop = `${totalCount} 部  ·  P.${pageIdx + 1}/${pageCount}`;
    ctx.fillStyle = "#C83E2B";
    ctx.font = `700 22px ${FONT}`;
    const mw = ctx.measureText(metaTop).width;
    ctx.fillText(metaTop, W - padX - mw, 92);

    if (subheading) {
      ctx.fillStyle = "#736E65";
      ctx.font = `500 20px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 126);
    }

    const lineY = subheading ? 142 : 114;
    ctx.fillStyle = "#1B1A18";
    ctx.fillRect(padX, lineY, W - padX * 2, 3);

    const listTop = lineY + 12;
    const listBottom = H - 78;
    const maxSlots = opts.showOrig ? 12 : 14;
    const rowH = (listBottom - listTop) / maxSlots;

    pageItems.forEach((item, i) => {
      const y = listTop + i * rowH;
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Alternating zebra tint
      if (i % 2 === 1) {
        ctx.fillStyle = "#FAF8F5";
        ctx.fillRect(padX - 8, y + 2, W - padX * 2 + 16, rowH - 4);
      }

      const stack = fitStack(fs(27), [fs(31)], rowH - 10);
      const base1 = y + Math.round((rowH - stack.total) / 2) + stack.capH;
      const base2 = base1 + stack.gaps[0];

      // Number
      ctx.fillStyle = "#C83E2B";
      ctx.font = `700 ${fs(27)}px monospace`;
      ctx.fillText(num, padX, base1);

      // Right rating pills
      const pillH = Math.min(Math.round(34 * sc), Math.floor(rowH * 0.48));
      const usedW = drawTagPills(ctx, tags, {
        rightX: W - padX,
        topY: base1 - Math.round(pillH * 0.76),
        h: pillH,
        fontSize: fs(tags.length > 1 ? 19 : 21),
        padX: tags.length > 1 ? 10 : 13,
        gap: 6,
        maxW: 390,
      });
      const rightReserve = usedW ? usedW + 14 : 0;

      const tx = padX + Math.round(52 * Math.max(1, sc * 0.95));
      const availW = W - padX - tx - rightReserve;

      // Title
      ctx.fillStyle = "#1B1A18";
      ctx.font = `700 ${fs(30)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), availW), tx, base1);

      // Sub-info (year/season + station + lead + optional note)
      const subBits = [`${item.y || ""} ${item.s || ""}`.trim()];
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) subBits.push(item.t);
      if (item.st) subBits.push(item.st);
      if (opts.showLead && item.lead) subBits.push(item.lead);
      if (note) subBits.push(`「${note}」`);

      ctx.fillStyle = "#6B665D";
      ctx.font = `500 ${fs(23)}px ${FONT}`;
      ctx.fillText(truncate(ctx, subBits.filter(Boolean).join(" · "), W - padX - tx), tx, base2);

      // Hairline divider
      if (i < pageItems.length - 1) {
        ctx.strokeStyle = "#EFECE6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, y + rowH);
        ctx.lineTo(W - padX, y + rowH);
        ctx.stroke();
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 40, "#8C867B", 15, 13, 16, "#9E988D");
  }

  // =========================================================================
  // Template 6: 暗色圖鑑（Compact Dark Grid — 1080×1350 4:5 多張輪播，每張 12–14 部）
  // 午夜松青深色底＋俐落雙欄微卡片＋青瓷／柔金點綴，適合 FB / IG / Threads 多張滑動
  // =========================================================================
  function drawCompactDark(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;
    const sc = getScale(opts);
    const fs = (px) => Math.round(px * sc);
    const hfs = (px) => Math.round(px * (1 + (sc - 1) * 0.35));

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0F172A");
    bg.addColorStop(0.55, "#132234");
    bg.addColorStop(1, "#0C1524");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle top-right & bottom-left glow
    const g1 = ctx.createRadialGradient(W - 90, 90, 10, W - 90, 90, 360);
    g1.addColorStop(0, "rgba(45, 212, 191, 0.14)");
    g1.addColorStop(1, "rgba(45, 212, 191, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(100, H - 120, 10, 100, H - 120, 340);
    g2.addColorStop(0, "rgba(251, 191, 36, 0.10)");
    g2.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    const padX = 40;

    // Compact header
    ctx.fillStyle = "#F8FAFC";
    ctx.font = `800 ${hfs(38)}px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2 - 200), padX, 74);

    const badgeTop = `${totalCount} 部` + (pageCount > 1 ? ` · ${pageIdx + 1}/${pageCount}` : "");
    ctx.font = `700 19px ${FONT}`;
    const bwTop = ctx.measureText(badgeTop).width + 26;
    ctx.fillStyle = "rgba(94, 234, 212, 0.14)";
    roundRect(ctx, W - padX - bwTop, 43, bwTop, 34, 17);
    ctx.fill();
    ctx.strokeStyle = "rgba(94, 234, 212, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#5EEAD4";
    ctx.fillText(badgeTop, W - padX - bwTop + 13, 67);

    if (subheading) {
      ctx.fillStyle = "#94A3B8";
      ctx.font = `500 18px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 102);
    }

    const cols = 2;
    const rows = opts.showOrig ? 8 : 10;
    const gridTop = subheading ? 120 : 96;
    const gridBottom = H - 52;
    const colGap = 14;
    const rowGap = 9;
    const cardW = (W - padX * 2 - colGap) / cols;
    const cardH = (gridBottom - gridTop - rowGap * (rows - 1)) / rows;

    pageItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = padX + col * (cardW + colGap);
      const y = gridTop + row * (cardH + rowGap);
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const tags = opts.showRating ? getMetaTags(meta) : [];
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Frosted dark card
      ctx.fillStyle = "rgba(30, 44, 66, 0.80)";
      roundRect(ctx, x, y, cardW, cardH, 11);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle left accent line
      const barGrad = ctx.createLinearGradient(0, y + 10, 0, y + cardH - 10);
      if (tags.includes("love")) {
        barGrad.addColorStop(0, "#FB7185");
        barGrad.addColorStop(1, "#FDBA74");
      } else {
        barGrad.addColorStop(0, "#5EEAD4");
        barGrad.addColorStop(1, "#38BDF8");
      }
      ctx.fillStyle = barGrad;
      roundRect(ctx, x + 10, y + 12, 4, cardH - 24, 2);
      ctx.fill();

      const tx = x + 24;
      const innerW = cardW - 36;
      const hasOrig = Boolean(opts.showOrig && item.zh && item.t && item.zh !== item.t);

      // Compute exact vertical stack to vertically center lines inside the tight card
      const rawGaps = [];
      if (hasOrig) rawGaps.push(fs(25));
      rawGaps.push(fs(hasOrig ? 28 : (note ? 30 : 33))); // meta line
      if (note) rawGaps.push(fs(27));
      const stack = fitStack(fs(24), rawGaps, cardH - 12);
      let curY = y + Math.round((cardH - stack.total) / 2) + stack.capH;
      let gi = 0;

      // Top line: number + title + optional right rating pills
      const pillH = Math.min(Math.round(28 * sc), Math.floor(cardH * 0.34));
      const usedW = drawTagPills(ctx, tags, {
        rightX: x + cardW - 10,
        topY: curY - Math.round(pillH * 0.8),
        h: pillH,
        fontSize: fs(tags.length > 1 ? 15 : 18),
        padX: tags.length > 1 ? 7 : 9,
        gap: 5,
        dark: true,
        maxW: cardW - 220,
      });
      const numOff = Math.round(35 * Math.max(1, sc * 0.95));
      const titleW = innerW - numOff - (usedW ? usedW + 8 : 0);

      ctx.fillStyle = "#5EEAD4";
      ctx.font = `700 ${fs(22)}px monospace`;
      ctx.fillText(num, tx, curY);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = `700 ${fs(26)}px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), titleW), tx + numOff, curY);

      if (hasOrig) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#94A3B8";
        ctx.font = `400 ${fs(18)}px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, innerW), tx, curY);
      }

      // Lead + Year/Season + Station
      curY += stack.gaps[gi++];
      const line2 = [];
      if (opts.showLead && item.lead) line2.push(item.lead);
      line2.push(`${item.y || ""} ${item.s || ""}`.trim());
      if (item.st) line2.push(item.st);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 ${fs(21)}px ${FONT}`;
      ctx.fillText(truncate(ctx, line2.filter(Boolean).join(" · "), innerW), tx, curY);

      if (note) {
        curY += stack.gaps[gi++];
        ctx.fillStyle = "#FCD34D";
        ctx.font = `600 ${fs(19)}px ${FONT}`;
        ctx.fillText(truncate(ctx, `「${note}」`, innerW), tx, curY);
      }
    });

    // Footer
    drawCredit(ctx, padX, H - 13, "#64748B", 14, 12, 15, "#526277");
  }

  function renderPage(items, tpl, pageIdx, opts) {
    const pages = paginate(items, tpl, opts);
    const safeIdx = Math.max(0, Math.min(pageIdx, pages.length - 1));
    const perPage = perPageFor(tpl, opts);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const info = {
      heading: opts.heading,
      subheading: opts.subheading,
      pageIdx: safeIdx,
      pageCount: pages.length,
      startIndex: safeIdx * perPage,
      totalCount: items.length,
      opts,
    };

    if (tpl === "ticket") drawTicket(ctx, pages[safeIdx], info);
    else if (tpl === "midnight") drawMidnight(ctx, pages[safeIdx], info);
    else if (tpl === "compact_grid") drawCompactGrid(ctx, pages[safeIdx], info);
    else if (tpl === "compact_list") drawCompactList(ctx, pages[safeIdx], info);
    else if (tpl === "compact_dark") drawCompactDark(ctx, pages[safeIdx], info);
    else drawEditorial(ctx, pages[safeIdx], info);

    return { canvas, pageIdx: safeIdx, pageCount: pages.length };
  }

  return { renderPage, paginate };
})();
