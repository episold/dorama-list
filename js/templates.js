// 3 套全新原創 SNS 高解析圖片模板（1080 × 1350，4:5 IG / Threads 黃金比例）
window.SnsTemplates = (() => {
  const W = 1080;
  const H = 1350;
  const FONT = '"PingFang TC", "Noto Sans TC", "Hiragino Sans", "Microsoft JhengHei", -apple-system, sans-serif';
  const SERIF = '"Hiragino Mincho ProN", "Noto Serif TC", "Songti TC", Georgia, serif';

  const RATING_COLORS = {
    love: { bg: "#FDE8E8", fg: "#B91C1C", darkBg: "rgba(244,63,94,0.22)", darkFg: "#FDA4AF" },
    good: { bg: "#FEF3C7", fg: "#B45309", darkBg: "rgba(245,158,11,0.22)", darkFg: "#FCD34D" },
    ok:   { bg: "#E0F2FE", fg: "#0369A1", darkBg: "rgba(56,189,248,0.22)", darkFg: "#7DD3FC" },
    meh:  { bg: "#F3F4F6", fg: "#4B5563", darkBg: "rgba(156,163,175,0.22)", darkFg: "#D1D5DB" },
    drop: { bg: "#EDE9FE", fg: "#6D28D9", darkBg: "rgba(167,139,250,0.22)", darkFg: "#C4B5FD" },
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

  function ratingBadgeText(meta) {
    const r = meta.rating ? window.App.RATING_BY_ID[meta.rating] : null;
    if (!r) return "";
    return `${r.emoji} ${r.label}`;
  }

  function perPageFor(tpl, opts) {
    if (tpl === "compact_grid") return opts.showOrig ? 10 : 12;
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

  // =========================================================================
  // Template 1: 雜誌特輯（Editorial Magazine）
  // 暖象牙紙底、墨黑排版、朱紅重點線與編號，清爽耐看像日系生活誌
  // =========================================================================
  function drawEditorial(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;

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
    ctx.font = `800 56px ${SERIF}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    if (subheading) {
      ctx.fillStyle = "#6E6960";
      ctx.font = `500 24px ${FONT}`;
      ctx.fillText(truncate(ctx, subheading, W - padX * 2), padX, 218);
    }

    // Double editorial rule
    const ruleY = subheading ? 244 : 210;
    ctx.fillStyle = "#1B1A18";
    ctx.fillRect(padX, ruleY, W - padX * 2, 3);
    ctx.fillStyle = "#D9D1C3";
    ctx.fillRect(padX, ruleY + 8, W - padX * 2, 1);

    // Items
    const listTop = ruleY + 34;
    const listBottom = H - 110;
    const rowH = Math.min(126, (listBottom - listTop) / Math.max(pageItems.length, 1));

    if (!pageItems.length) {
      ctx.fillStyle = "#8C867B";
      ctx.font = `500 30px ${FONT}`;
      ctx.fillText("清單目前是空的，請先挑選日劇", padX, listTop + 80);
    }

    pageItems.forEach((item, i) => {
      const y = listTop + i * rowH;
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const badge = opts.showRating ? ratingBadgeText(meta) : "";
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Number column
      ctx.fillStyle = "#C83E2B";
      ctx.font = `700 30px ${SERIF}`;
      ctx.fillText(num, padX, y + 36);

      // Right rating pill
      let badgeW = 0;
      if (badge) {
        ctx.font = `700 22px ${FONT}`;
        badgeW = ctx.measureText(badge).width + 32;
        const bx = W - padX - badgeW;
        const rc = RATING_COLORS[meta.rating] || RATING_COLORS.ok;
        ctx.fillStyle = rc.bg;
        roundRect(ctx, bx, y + 8, badgeW, 38, 19);
        ctx.fill();
        ctx.fillStyle = rc.fg;
        ctx.fillText(badge, bx + 16, y + 35);
      }

      // Main title
      const textX = padX + 64;
      const maxTitleW = W - padX - textX - (badgeW ? badgeW + 18 : 0);
      ctx.fillStyle = "#1B1A18";
      ctx.font = `700 31px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxTitleW), textX, y + 36);

      // Optional original title
      let curY = y + 66;
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) {
        ctx.fillStyle = "#8A8479";
        ctx.font = `400 20px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, W - padX - textX), textX, curY);
        curY += 26;
      }

      // Metadata line
      ctx.fillStyle = "#5F5A52";
      ctx.font = `500 21px ${FONT}`;
      const metaLine = formatItemMeta(item, opts) + (note ? `  ｜  「${note}」` : "");
      ctx.fillText(truncate(ctx, metaLine, W - padX - textX), textX, curY);

      // Row divider
      if (i < pageItems.length - 1) {
        ctx.strokeStyle = "#E6DFD3";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, y + rowH - 12);
        ctx.lineTo(W - padX, y + rowH - 12);
        ctx.stroke();
      }
    });

    // Footer
    ctx.fillStyle = "#8A8479";
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText("日劇清單產生器", padX, H - 68);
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
    ctx.font = `800 50px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    ctx.fillStyle = "#7D6F5B";
    ctx.font = `500 23px ${FONT}`;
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
      const badge = opts.showRating ? ratingBadgeText(meta) : "";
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
      ctx.font = `700 26px monospace`;
      const nw = ctx.measureText(num).width;
      ctx.fillText(num, padX + (66 - nw) / 2, y + cardH / 2 + 9);

      // Stamp rating on right
      let stampSpace = 0;
      if (badge) {
        ctx.save();
        ctx.font = `700 21px ${FONT}`;
        const bw = ctx.measureText(badge).width + 28;
        stampSpace = bw + 20;
        const cx = W - padX - 18 - bw / 2;
        const cy = y + cardH / 2;
        ctx.translate(cx, cy);
        ctx.rotate(-0.07);
        const rc = RATING_COLORS[meta.rating] || RATING_COLORS.ok;
        ctx.fillStyle = rc.bg;
        roundRect(ctx, -bw / 2, -21, bw, 42, 8);
        ctx.fill();
        ctx.strokeStyle = rc.fg;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = rc.fg;
        ctx.fillText(badge, -bw / 2 + 14, 8);
        ctx.restore();
      }

      const cx = padX + 86;
      const maxW = W - padX - 20 - cx - stampSpace;
      const topOffset = opts.showOrig && item.zh && item.t && item.zh !== item.t ? 34 : 44;

      ctx.fillStyle = "#1E293B";
      ctx.font = `700 29px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxW), cx, y + topOffset);

      let lineY = y + topOffset + 32;
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) {
        ctx.fillStyle = "#7C7262";
        ctx.font = `400 19px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, maxW), cx, lineY - 4);
        lineY += 26;
      }

      ctx.fillStyle = "#5B5347";
      ctx.font = `500 20px ${FONT}`;
      ctx.fillText(truncate(ctx, formatItemMeta(item, opts), maxW), cx, lineY);

      if (note) {
        ctx.fillStyle = "#B87D2B";
        ctx.font = `600 20px ${FONT}`;
        ctx.fillText(truncate(ctx, `✎ ${note}`, maxW), cx, Math.min(y + cardH - 14, lineY + 28));
      }
    });

    // Footer
    ctx.fillStyle = "#8C7F6B";
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText("★ 觀劇票根收藏  ·  日劇清單產生器", padX, H - 74);
  }

  // =========================================================================
  // Template 3: 暗夜霓虹（Midnight Cinema）
  // 深邃影院漸層底＋柔和青金光暈＋半透明卡片，極適合 IG / Threads 深色吸睛
  // =========================================================================
  function drawMidnight(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;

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
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText(truncate(ctx, heading || "我的日劇清單", W - padX * 2), padX, 178);

    if (subheading) {
      ctx.fillStyle = "#94A3B8";
      ctx.font = `500 24px ${FONT}`;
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
      const badge = opts.showRating ? ratingBadgeText(meta) : "";
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Glass card
      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      roundRect(ctx, padX, y, W - padX * 2, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Number glow
      ctx.fillStyle = "#F2C94C";
      ctx.font = `800 30px ${FONT}`;
      ctx.fillText(num, padX + 24, y + 48);

      // Right rating pill
      let badgeW = 0;
      if (badge) {
        ctx.font = `700 21px ${FONT}`;
        badgeW = ctx.measureText(badge).width + 30;
        const bx = W - padX - 22 - badgeW;
        const rc = RATING_COLORS[meta.rating] || RATING_COLORS.ok;
        ctx.fillStyle = rc.darkBg;
        roundRect(ctx, bx, y + 18, badgeW, 38, 19);
        ctx.fill();
        ctx.fillStyle = rc.darkFg;
        ctx.fillText(badge, bx + 15, y + 44);
      }

      const tx = padX + 82;
      const maxTitleW = W - padX - 24 - tx - (badgeW ? badgeW + 16 : 0);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = `700 30px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), maxTitleW), tx, y + 46);

      let curY = y + 78;
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) {
        ctx.fillStyle = "#94A3B8";
        ctx.font = `400 19px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, W - padX - 24 - tx), tx, curY - 2);
        curY += 26;
      }

      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 20px ${FONT}`;
      ctx.fillText(truncate(ctx, formatItemMeta(item, opts), W - padX - 24 - tx), tx, curY);

      if (note) {
        ctx.fillStyle = "#7DD3FC";
        ctx.font = `600 20px ${FONT}`;
        ctx.fillText(truncate(ctx, `“${note}”`, W - padX - 24 - tx), tx, Math.min(y + cardH - 14, curY + 28));
      }
    });

    // Footer
    ctx.fillStyle = "#64748B";
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText("MIDNIGHT CINEMA  ·  日劇清單產生器", padX, H - 48);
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
    ctx.font = `800 44px ${FONT}`;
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
    const rows = opts.showOrig ? 5 : 6;
    const gridTop = subheading ? 150 : 122;
    const gridBottom = H - 72;
    const colGap = 18;
    const rowGap = 14;
    const cardW = (W - padX * 2 - colGap) / cols;
    const cardH = (gridBottom - gridTop - rowGap * (rows - 1)) / rows;

    pageItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = padX + col * (cardW + colGap);
      const y = gridTop + row * (cardH + rowGap);
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const badge = opts.showRating ? ratingBadgeText(meta) : "";
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Card surface
      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, x, y, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Left subtle accent bar
      ctx.fillStyle = meta.rating === "love" ? "#E11D48" : "#334155";
      roundRect(ctx, x, y + 14, 5, cardH - 28, 2.5);
      ctx.fill();

      const innerX = x + 18;
      const innerW = cardW - 32;

      // Top row inside card: Number + Year/Season + Rating pill
      ctx.fillStyle = "#C83E2B";
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(num, innerX, y + 32);

      const ys = `${item.y || ""} ${item.s || ""}`.trim();
      ctx.fillStyle = "#64748B";
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(ys, innerX + 34, y + 31);

      if (badge) {
        ctx.font = `700 17px ${FONT}`;
        const bw = ctx.measureText(badge).width + 20;
        const bx = x + cardW - 14 - bw;
        const rc = RATING_COLORS[meta.rating] || RATING_COLORS.ok;
        ctx.fillStyle = rc.bg;
        roundRect(ctx, bx, y + 11, bw, 28, 14);
        ctx.fill();
        ctx.fillStyle = rc.fg;
        ctx.fillText(badge, bx + 10, y + 31);
      }

      // Drama title
      ctx.fillStyle = "#0F172A";
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), innerW), innerX, y + 68);

      let curY = y + 98;
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) {
        ctx.fillStyle = "#94A3B8";
        ctx.font = `400 17px ${FONT}`;
        ctx.fillText(truncate(ctx, item.t, innerW), innerX, curY - 4);
        curY += 24;
      }

      // Station + Lead
      const subParts = [];
      if (item.st) subParts.push(item.st);
      if (opts.showLead && item.lead) subParts.push(item.lead);
      if (subParts.length) {
        ctx.fillStyle = "#475569";
        ctx.font = `500 18px ${FONT}`;
        ctx.fillText(truncate(ctx, subParts.join(" · "), innerW), innerX, curY);
        curY += 26;
      }

      // Optional short note
      if (note) {
        ctx.fillStyle = "#B45309";
        ctx.font = `600 18px ${FONT}`;
        ctx.fillText(truncate(ctx, `“${note}”`, innerW), innerX, Math.min(y + cardH - 14, curY + 2));
      }
    });

    // Footer
    ctx.fillStyle = "#64748B";
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText("日劇清單產生器 · 雙欄圖鑑", padX, H - 30);
    const pStr = `${pageIdx + 1} / ${pageCount}`;
    const pw = ctx.measureText(pStr).width;
    ctx.fillText(pStr, W - padX - pw, H - 30);
  }

  // =========================================================================
  // Template 5: 精簡清單（Compact Checklist — 每張 12–14 部）
  // 單欄高密度清爽條列，一張可放 14 部，最適合快速分享整季／整年片單
  // =========================================================================
  function drawCompactList(ctx, pageItems, ctxInfo) {
    const { heading, subheading, pageIdx, pageCount, startIndex, totalCount, opts } = ctxInfo;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    // Subtle paper border
    ctx.strokeStyle = "#E5E0D6";
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    const padX = 58;
    // Compact header
    ctx.fillStyle = "#1B1A18";
    ctx.font = `800 42px ${FONT}`;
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
    const listBottom = H - 68;
    const maxSlots = opts.showOrig ? 12 : 14;
    const rowH = (listBottom - listTop) / maxSlots;

    pageItems.forEach((item, i) => {
      const y = listTop + i * rowH;
      const num = String(startIndex + i + 1).padStart(2, "0");
      const meta = window.App.getMeta(item.id);
      const badge = opts.showRating ? ratingBadgeText(meta) : "";
      const note = opts.showRating && meta.note ? meta.note.trim() : "";

      // Alternating zebra tint
      if (i % 2 === 1) {
        ctx.fillStyle = "#FAF8F5";
        ctx.fillRect(padX - 8, y + 2, W - padX * 2 + 16, rowH - 4);
      }

      // Number
      ctx.fillStyle = "#C83E2B";
      ctx.font = `700 22px monospace`;
      ctx.fillText(num, padX, y + 34);

      // Right rating pill
      let rightReserve = 0;
      if (badge) {
        ctx.font = `700 18px ${FONT}`;
        const bw = ctx.measureText(badge).width + 22;
        rightReserve = bw + 14;
        const bx = W - padX - bw;
        const rc = RATING_COLORS[meta.rating] || RATING_COLORS.ok;
        ctx.fillStyle = rc.bg;
        roundRect(ctx, bx, y + 11, bw, 30, 15);
        ctx.fill();
        ctx.fillStyle = rc.fg;
        ctx.fillText(badge, bx + 11, y + 32);
      }

      const tx = padX + 46;
      const availW = W - padX - tx - rightReserve;

      // Title
      ctx.fillStyle = "#1B1A18";
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(truncate(ctx, window.App.displayTitle(item), availW), tx, y + 34);

      // Sub-info (year/season + station + lead + optional note)
      const subBits = [`${item.y || ""} ${item.s || ""}`.trim()];
      if (opts.showOrig && item.zh && item.t && item.zh !== item.t) subBits.push(item.t);
      if (item.st) subBits.push(item.st);
      if (opts.showLead && item.lead) subBits.push(item.lead);
      if (note) subBits.push(`「${note}」`);

      ctx.fillStyle = "#6B665D";
      ctx.font = `500 18px ${FONT}`;
      ctx.fillText(truncate(ctx, subBits.filter(Boolean).join(" · "), W - padX - tx), tx, y + 62);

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
    ctx.fillStyle = "#8C867B";
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText("日劇清單產生器 · 精簡清單", padX, H - 42);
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
    else drawEditorial(ctx, pages[safeIdx], info);

    return { canvas, pageIdx: safeIdx, pageCount: pages.length };
  }

  return { renderPage, paginate };
})();
