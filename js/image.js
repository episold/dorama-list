// 三種固定風格的清單圖片（Canvas 繪製，不需外部套件）
(() => {
  const W = 1080;
  const SEASON_COLOR = { 冬: "#6ea8ff", 春: "#ff8fb1", 夏: "#3fd0b6", 秋: "#ffa15c", 不分季: "#9ea3c0" };
  const SANS = '"PingFang TC","Hiragino Sans","Noto Sans TC",sans-serif';
  const SERIF = '"Songti TC","Hiragino Mincho ProN","Noto Serif TC",serif';
  const PER_PAGE = { guide: 20, paper: 16, night: 30 };
  const font = (size, weight, family) => `${weight} ${size}px ${family}`;

  function wrap(ctx, text, width, maxLines) {
    const lines = [""];
    for (const ch of text) {
      if (ctx.measureText(lines[lines.length - 1] + ch).width > width && lines[lines.length - 1]) lines.push("");
      lines[lines.length - 1] += ch;
    }
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(last + "…").width > width) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
    }
    return lines;
  }

  // 一部戲的文字區塊：回傳高度與繪製函式
  function block(ctx, d, width, o) {
    const rows = [];
    const push = (text, size, weight, color, gap, maxLines) => {
      ctx.font = font(size, weight, o.family);
      wrap(ctx, text, width, maxLines).forEach((line, i) =>
        rows.push({ line, size, weight, color, gap: i ? 4 : gap }));
    };
    push(d.zh || d.t, o.title, 700, o.ink, 0, 2);
    if (d.zh) push(`（${d.t}）`, o.sub, 400, o.muted, 6, 1);
    if (d.lead) push(`主演　${d.lead}`, o.lead, 600, o.accent, 10, 2);
    push(`${d.y} ${d.s}　${d.st || ""}`.trim(), o.meta, 400, o.muted, 10, 1);
    const height = rows.reduce((sum, r) => sum + r.gap + r.size * 1.2, 0);
    const draw = (ctx, x, y, align = "left") => {
      ctx.textAlign = align;
      ctx.textBaseline = "top";
      for (const r of rows) {
        y += r.gap;
        ctx.font = font(r.size, r.weight, o.family);
        ctx.fillStyle = r.color;
        ctx.fillText(r.line, x, y);
        y += r.size * 1.2;
      }
    };
    return { height, draw };
  }

  function canvas(height) {
    const el = document.createElement("canvas");
    el.width = W;
    el.height = Math.ceil(height);
    return [el, el.getContext("2d")];
  }

  const rect = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  function text(ctx, str, x, y, spec, color, align = "left") {
    ctx.font = spec; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "top"; ctx.fillText(str, x, y);
  }

  const STYLES = {
    // 節目表：深藍抬頭、紅色編號
    guide(items, info) {
      const o = { family: SANS, ink: "#1c2233", muted: "#6b6f7e", accent: "#a5301f", title: 42, sub: 26, lead: 32, meta: 23 };
      const measure = canvas(10)[1];
      const blocks = items.map((d) => block(measure, d, W - 240, o));
      const [el, ctx] = canvas(260 + blocks.reduce((s, b) => s + b.height + 56, 0) + 90);
      rect(ctx, 0, 0, W, el.height, "#f6f3ec");
      rect(ctx, 0, 0, W, 210, "#1c2233");
      rect(ctx, 0, 210, W, 10, "#c8402f");
      text(ctx, info.heading, 70, 62, font(62, 800, SANS), "#f6f3ec");
      text(ctx, `共 ${info.total} 部`, 70, 146, font(30, 500, SANS), "#c9cbd6");
      let y = 250;
      blocks.forEach((b, i) => {
        text(ctx, String(info.offset + i + 1).padStart(2, "0"), 70, y + 28, font(44, 800, SANS), "#c8402f");
        b.draw(ctx, 180, y + 24);
        y += b.height + 56;
        rect(ctx, 70, y, W - 140, 2, "#ded8ca");
      });
      text(ctx, "日劇清單產生器", W - 70, el.height - 56, font(22, 400, SANS), "#9a9cab", "right");
      return el;
    },

    // 文庫本：米色、明體、置中
    paper(items, info) {
      const o = { family: SERIF, ink: "#2b241c", muted: "#8a7c68", accent: "#6d4a2a", title: 44, sub: 26, lead: 31, meta: 22 };
      const measure = canvas(10)[1];
      const blocks = items.map((d) => block(measure, d, W - 260, o));
      const [el, ctx] = canvas(310 + blocks.reduce((s, b) => s + b.height + 76, 0) + 100);
      rect(ctx, 0, 0, W, el.height, "#efe6d2");
      ctx.strokeStyle = "#8a7c68"; ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, W - 72, el.height - 72);
      ctx.strokeRect(48, 48, W - 96, el.height - 96);
      text(ctx, info.heading, W / 2, 112, font(60, 700, SERIF), "#2b241c", "center");
      text(ctx, `—　${info.total} 部　—`, W / 2, 204, font(30, 400, SERIF), "#8a7c68", "center");
      let y = 300;
      blocks.forEach((b, i) => {
        b.draw(ctx, W / 2, y, "center");
        y += b.height + 36;
        if (i < blocks.length - 1) text(ctx, "◆", W / 2, y - 6, font(16, 400, SERIF), "#b7a88d", "center");
        y += 40;
      });
      return el;
    },

    // 深夜放送：深色雙欄卡片，季節色條
    night(items, info) {
      const o = { family: SANS, ink: "#ffffff", muted: "#9ea3c0", accent: "#ffd479", title: 32, sub: 21, lead: 25, meta: 19 };
      const measure = canvas(10)[1];
      const cw = (W - 60 * 2 - 24) / 2;
      const blocks = items.map((d) => block(measure, d, cw - 62, o));
      const rows = [];
      for (let i = 0; i < blocks.length; i += 2) rows.push(Math.max(blocks[i].height, blocks[i + 1]?.height || 0) + 48);
      const [el, ctx] = canvas(240 + rows.reduce((s, h) => s + h + 20, 0) + 80);
      const bg = ctx.createLinearGradient(0, 0, W, el.height);
      bg.addColorStop(0, "#14142b"); bg.addColorStop(1, "#2a1745");
      rect(ctx, 0, 0, W, el.height, bg);
      text(ctx, info.heading, 60, 66, font(58, 800, SANS), "#ffffff");
      text(ctx, `ON AIR · ${info.total} 部`, 60, 148, font(28, 600, SANS), "#ff8fb1");
      let y = 220;
      rows.forEach((h, r) => {
        [0, 1].forEach((c) => {
          const i = r * 2 + c;
          if (!blocks[i]) return;
          const x = 60 + c * (cw + 24);
          ctx.fillStyle = "#ffffff12";
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(x, y, cw, h, 18) : ctx.rect(x, y, cw, h);
          ctx.fill();
          rect(ctx, x + 18, y + 24, 7, h - 48, SEASON_COLOR[items[i].s]);
          blocks[i].draw(ctx, x + 42, y + 24);
        });
        y += h + 20;
      });
      return el;
    },
  };

  window.ListImage = {
    pages: (style, list) => Math.max(1, Math.ceil(list.length / PER_PAGE[style])),
    render(style, list, page, heading) {
      const offset = page * PER_PAGE[style];
      return STYLES[style](list.slice(offset, offset + PER_PAGE[style]), { heading, total: list.length, offset });
    },
  };
})();
