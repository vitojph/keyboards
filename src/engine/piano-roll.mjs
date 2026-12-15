import { delayedEntryText, groupStart } from "./timing.mjs";

const pad2 = n => String(n).padStart(2, '0');

function drawLandscapes({ fieldLines, stripes, distant, mills, near }) {
  const lines = [];
  for (let i = 1; i <= 25; i++) {
    const t = i / 25, x = 85 - 269 * t * t;
    for (const side of [-1, 1]) {
      const y = 103 + side * 126 * t;
      lines.push(`<path d="M420 103C${420 + x} ${y} ${622 - x} ${y} 622 103" opacity="${1 - 0.68 * t}"/>`);
    }
  }
  fieldLines.innerHTML = lines.join('');
  let seed = 375;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rect(x, y, w, h, c) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`; }
  let stripesSvg = '';
  for (let y = 62; y < 190; y += 7) stripesSvg += rect(438, y, 200, 0.25 + (y - 62) * 0.033, '#893828');
  stripes.innerHTML = stripesSvg;
  let sky = '';
  for (let i = 0; i < 143; i++) {
    const x = 210 + random() * 565, y = random() * 132;
    if ((x - 539) ** 2 + (y - 117) ** 2 > 91 ** 2) sky += rect(x, y, 1 + random() * 1.5, 1, '#ffba7c88');
  }
  for (let i = 0; i < 38; i++) sky += rect(270 + random() * 440, 62 + random() * 92, 12 + random() * 65, 0.8, '#ffb7723f');
  distant.innerHTML = sky;
  function factories(base, ink) {
    let svg = '';
    for (let x = 254; x < 785;) {
      const w = 8 + Math.floor(random() * 25), y = base - Math.floor(random() * 28);
      svg += rect(x, y, w, 203 - y, ink);
      if (random() > 0.41) svg += rect(x + 2, y - 6, w * 0.6, 6, ink);
      if (random() > 0.54) svg += rect(x + 3, y - 16, 1, 16, ink);
      if (random() > 0.65) svg += `<path d="M${x} ${y}l${w} -10v12h-${w}Z" fill="${ink}"/>`;
      for (let j = 0; j < 3; j++) for (let i = 2; i < w - 2; i += 4) {
        if (random() > 0.64) svg += rect(x + i, y + 3 + j * 5, 2, 1.5, random() < 0.2 ? '#ffb056' : '#99502e');
      }
      x += w;
    }
    return svg;
  }
  mills.innerHTML = factories(169, '#3d2521');
  near.innerHTML = factories(182, '#18161a');
}

function drawRibbon(curvesEl) {
  const paths = [];
  for (let i = 0; i < 62; i++) {
    const t = i / 61, arc = Math.sin(Math.PI * t);
    const d = `M0 ${95 + 65 * t}
      C110 ${220 - 182 * t} ${136 + 60 * t} ${-84 + 324 * t} ${251 + 30 * t} ${122 + 38 * t}
      S${375 + 78 * t} ${190 - 308 * t} ${466 + 46 * t} ${80 + 86 * t}
      S${630 - 40 * t} ${216 - 342 * t} 710 ${44 + 83 * t}`;
    paths.push(`<path d="${d}" opacity="${0.94 - 0.34 * arc}"/>`);
  }
  curvesEl.innerHTML = paths.join('');
}

function drawPianoRoll(p, {
  width,
  height,
  unit,
  keys,
  lookup,
  track,
  following,
  preview,
  rollNotes,
  visibleNotes,
  position,
  lookahead,
  rate,
  piece,
  leftHandEnabled,
  color,
  waitWaiting,
  monoFont
}) {
  p.clearRect(0, 0, width, height);
  for (const k of keys) {
    if (k.dark) continue;
    const edge = Math.round(k.x - unit / 2);
    if (k.m % 12 === 0 || k.m % 12 === 5) {
      p.fillStyle = '#ffffff05';
      p.fillRect(edge, 0, unit, height);
    }
    p.fillStyle = k.m % 12 === 0 ? '#ffffff0e' : '#ffffff09';
    p.fillRect(edge, 0, 1, height);
  }
  const ahead = track.times || lookahead === 4 ? lookahead * Math.min(1, rate) : lookahead;
  const scale = height / ahead;
  const yAt = t => height - (t - position) * scale;
  for (let i = Math.ceil(position); i < position + ahead; i++) {
    const inNext = i >= track.length;
    const ph = inNext ? following : track;
    const local = inNext ? i - track.length : i;
    const meter = ph ? ph.meter : track.meter;
    const bar = local % meter === 0;
    const y = Math.round(yAt(i));
    p.fillStyle = bar ? '#ffffff25' : ph && groupStart(ph, local) ? '#ffffff16' : '#ffffff0b';
    p.fillRect(0, y, width, 1);
    if (width > 480 && ph && (i < track.length || preview.length)) {
      const index = Math.floor(local / meter);
      p.font = '11px ' + monoFont;
      p.textAlign = 'left';
      p.fillStyle = bar ? '#c3c7cd' : '#80858e';
      p.textBaseline = 'middle';
      p.fillText(bar ? pad2(ph.numbers?.[index] ?? index + 1) : '·', 9, y - Math.min(10, scale / 2));
    }
  }
  const shade = p.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, '#0b0c0e85');
  shade.addColorStop(1, '#10131900');
  p.fillStyle = shade;
  p.fillRect(0, 0, width, height);
  if (piece.delayedEntryHint && !leftHandEnabled) {
    const hint = delayedEntryText(track, following, rollNotes, position, ahead, piece.countUnit || 'count');
    if (hint) {
      p.fillStyle = '#c1c3c9';
      p.font = '13px Arial';
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillText(hint, width / 2, height / 2);
    }
  }
  for (const n of rollNotes) {
    if (n.end <= position || n.start > position + ahead) continue;
    const { x, dark } = lookup.get(n.m);
    const w = unit * (dark ? 0.62 : 0.87);
    const y = yAt(n.end) + 1.5;
    const end = yAt(n.start);
    const h = Math.max(3, end - y - 1);
    const lit = n.start <= position;
    const c = color[n.hand];
    const fill = p.createLinearGradient(0, Math.max(0, y), 0, Math.min(end, height));
    fill.addColorStop(0, n.hand ? '#d96c37' : '#27a7a1');
    fill.addColorStop(1, c);
    p.beginPath();
    p.roundRect(x - w / 2, y, w, h, Math.min(5, w * 0.19));
    p.fillStyle = lit ? c : fill;
    p.fill();
    p.strokeStyle = lit ? '#fffc' : '#ffffff52';
    p.lineWidth = 0.85;
    p.stroke();
    if (lit) {
      const glow = p.createRadialGradient(x, height, 1, x, height, unit * 1.15);
      glow.addColorStop(0, c + '77');
      glow.addColorStop(1, c + '00');
      p.fillStyle = glow;
      p.fillRect(x - unit * 1.2, height - unit * 1.2, unit * 2.4, unit * 1.2);
    }
    const label = n.label;
    const fs = Math.min(13, (w - 1.25) / (label.length * 0.58), h - 1.2);
    if (fs >= 7.5 && end > 10 && height - y > 10) {
      p.font = `bold ${fs}px monospace`;
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillStyle = n.hand ? '#421e0b' : '#09322d';
      p.fillText(label, x, Math.min(height - fs / 2 - 3, end - Math.min(h / 2 + 1, 14)), w - 3);
    }
  }
  for (const n of visibleNotes) {
    if (n.start <= position && n.end > position) {
      const k = lookup.get(n.m);
      p.fillStyle = color[n.hand];
      p.fillRect(k.x - k.w / 2, height - 3, k.w, 3);
    }
  }
  if (waitWaiting) {
    p.fillStyle = '#ff9655cc';
    p.fillRect(0, height - 2, width, 2);
  }
}

export { drawLandscapes, drawRibbon, drawPianoRoll };
