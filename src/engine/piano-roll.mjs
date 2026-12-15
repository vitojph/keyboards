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
  monoFont,
  loopRange = null,
  showFingering = false,
  showChords = false,
  rollPedals = [],
  rollChords = [],
  countIn = null,
  midiSustainDown = false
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
  const activeEnd = loopRange?.active ? loopRange.endBeat : track.length;

  // Shade outside A-B loop range when active.
  if (loopRange?.active) {
    const yA = yAt(loopRange.startBeat);
    const yB = yAt(loopRange.endBeat);
    p.fillStyle = '#0000004a';
    if (yB > 0) p.fillRect(0, 0, width, Math.min(height, yB));
    if (yA < height) p.fillRect(0, Math.max(0, yA), width, height - Math.max(0, yA));
  }

  for (let i = Math.ceil(position); i < position + ahead; i++) {
    const inNext = i >= activeEnd;
    const ph = inNext ? following : track;
    const local = inNext ? (loopRange?.active ? loopRange.startBeat + (i - activeEnd) : i - activeEnd) : i;
    const meter = ph ? ph.meter : track.meter;
    const bar = local % meter === 0;
    const y = Math.round(yAt(i));
    p.fillStyle = bar ? '#ffffff25' : ph && groupStart(ph, local) ? '#ffffff16' : '#ffffff0b';
    p.fillRect(0, y, width, 1);
    if (width > 480 && ph && (i < activeEnd || preview.length)) {
      const index = Math.floor(local / meter);
      p.font = '11px ' + monoFont;
      p.textAlign = 'left';
      p.fillStyle = bar ? '#c3c7cd' : '#80858e';
      p.textBaseline = 'middle';
      p.fillText(bar ? pad2(ph.numbers?.[index] ?? index + 1) : '·', 9, y - Math.min(10, scale / 2));
    }
  }

  // Draw A and B loop boundary markers.
  if (loopRange?.active) {
    for (const [beat, tag] of [[loopRange.startBeat, 'A'], [loopRange.endBeat, 'B']]) {
      const y = Math.round(yAt(beat));
      if (y < -2 || y > height + 2) continue;
      p.fillStyle = '#f59e0bcc';
      p.fillRect(0, y - 1, width, 2);
      p.fillStyle = '#f59e0b';
      p.beginPath();
      p.roundRect(width - 28, Math.max(4, Math.min(height - 20, y - 18)), 22, 16, 4);
      p.fill();
      p.font = 'bold 11px ' + monoFont;
      p.fillStyle = '#1d1407';
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillText(tag, width - 17, Math.max(12, Math.min(height - 12, y - 10)));
    }
  }

  // Dedicated sustain-pedal lane on the left edge when score pedals or live CC64 sustain are present.
  const hasPedalLane = rollPedals.length > 0 || midiSustainDown;
  if (hasPedalLane && width > 360) {
    const laneX = width > 480 ? 32 : 8;
    const laneW = 10;
    p.fillStyle = '#0c162099';
    p.fillRect(laneX - 2, 0, laneW + 4, height);
    p.fillStyle = '#38bdf822';
    p.fillRect(laneX + laneW + 2, 0, 1, height);
    for (const ped of rollPedals) {
      if (ped.end <= position || ped.start > position + ahead) continue;
      const yTop = Math.max(0, yAt(ped.end));
      const yBot = Math.min(height, yAt(ped.start));
      const h = Math.max(4, yBot - yTop);
      const active = ped.start <= position && position < ped.end;
      p.fillStyle = active ? '#38bdf8' : '#38bdf899';
      p.beginPath();
      p.roundRect(laneX, yTop + 1, laneW, Math.max(3, h - 2), 3);
      p.fill();
      if (active) {
        p.strokeStyle = '#e0f2fe';
        p.lineWidth = 1;
        p.stroke();
      }
      // Ped. onset tick and release asterisk marker
      if (yBot >= 12 && yBot <= height) {
        p.font = 'bold 9px ' + monoFont;
        p.fillStyle = active ? '#e0f2fe' : '#7dd3fc';
        p.textAlign = 'left';
        p.textBaseline = 'bottom';
        p.fillText('Ped', laneX + laneW + 5, yBot - 1);
      }
      if (yTop >= 8 && yTop <= height - 6) {
        p.fillStyle = '#bae6fd';
        p.fillRect(laneX - 1, yTop, laneW + 2, 2);
      }
    }
    if (midiSustainDown) {
      p.fillStyle = '#38bdf8cc';
      p.fillRect(laneX - 2, height - 4, laneW + 4, 4);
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
    const dynLevel = typeof n.level === 'number' ? Math.max(0.45, Math.min(1.1, n.level)) : 0.86;
    const fill = p.createLinearGradient(0, Math.max(0, y), 0, Math.min(end, height));
    fill.addColorStop(0, n.hand ? '#d96c37' : '#27a7a1');
    fill.addColorStop(1, c);
    p.save();
    p.globalAlpha = lit ? 1 : Math.min(1, 0.68 + dynLevel * 0.3);
    p.beginPath();
    p.roundRect(x - w / 2, y, w, h, Math.min(5, w * 0.19));
    p.fillStyle = lit ? c : fill;
    p.fill();
    p.strokeStyle = lit ? '#fffc' : dynLevel >= 0.95 ? '#ffffff88' : '#ffffff48';
    p.lineWidth = dynLevel >= 0.95 ? 1.05 : 0.85;
    p.stroke();
    p.restore();
    if (lit) {
      const glow = p.createRadialGradient(x, height, 1, x, height, unit * 1.15);
      glow.addColorStop(0, c + '77');
      glow.addColorStop(1, c + '00');
      p.fillStyle = glow;
      p.fillRect(x - unit * 1.2, height - unit * 1.2, unit * 2.4, unit * 1.2);
    }
    const label = n.label;
    const fs = Math.min(13, (w - 1.25) / (label.length * 0.58), h - 1.2);
    const bottomY = Math.min(height - fs / 2 - 3, end - Math.min(h / 2 + 1, 14));
    if (fs >= 7.5 && end > 10 && height - y > 10) {
      p.font = `bold ${fs}px monospace`;
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      p.fillStyle = n.hand ? '#421e0b' : '#09322d';
      p.fillText(label, x, bottomY, w - 3);
    }
    if (showFingering && n.finger && w >= 11 && h >= 22 && end > 20) {
      const badgeR = Math.min(6.5, w * 0.32);
      const fy = Math.max(y + badgeR + 2, bottomY - fs / 2 - badgeR - 3);
      if (fy >= y + badgeR + 1 && fy + badgeR < bottomY - fs / 2 + 1 && fy < height - 6) {
        p.beginPath();
        p.arc(x, fy, badgeR, 0, Math.PI * 2);
        p.fillStyle = '#121417cc';
        p.fill();
        p.font = `700 ${Math.max(8, Math.round(badgeR * 1.45))}px ${monoFont}`;
        p.fillStyle = '#f8fafc';
        p.textAlign = 'center';
        p.textBaseline = 'middle';
        p.fillText(String(n.finger), x, fy + 0.5);
      }
    }
  }

  // Optional chord-symbol overlays along the right edge of the piano roll.
  if (showChords && rollChords.length && width > 420) {
    p.font = '600 11px ' + monoFont;
    p.textAlign = 'right';
    p.textBaseline = 'middle';
    const rightPad = loopRange?.active ? 34 : 10;
    for (const ch of rollChords) {
      if (ch.start < position - 0.01 || ch.start > position + ahead) continue;
      const y = yAt(ch.start);
      if (y < 14 || y > height - 8) continue;
      const textW = p.measureText(ch.symbol).width;
      const boxW = textW + 12;
      const boxX = width - rightPad - boxW;
      const boxY = Math.max(4, y - 19);
      p.fillStyle = '#181b22dd';
      p.strokeStyle = '#ff965566';
      p.lineWidth = 1;
      p.beginPath();
      p.roundRect(boxX, boxY, boxW, 17, 5);
      p.fill();
      p.stroke();
      p.fillStyle = '#ffd5b3';
      p.fillText(ch.symbol, width - rightPad - 6, boxY + 9);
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

  // Count-in visual overlay centered on the piano roll.
  if (countIn?.active) {
    const boxW = Math.min(220, width - 32);
    const boxH = 82;
    const bx = (width - boxW) / 2;
    const by = (height - boxH) / 2;
    p.fillStyle = '#121417e8';
    p.strokeStyle = '#ff9655cc';
    p.lineWidth = 1.5;
    p.beginPath();
    p.roundRect(bx, by, boxW, boxH, 12);
    p.fill();
    p.stroke();
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.font = '600 11px ' + monoFont;
    p.fillStyle = '#ff9655';
    p.fillText('COUNT-IN', width / 2, by + 18);
    p.font = '700 30px ' + monoFont;
    p.fillStyle = '#f4f2ec';
    p.fillText(String(countIn.beat + 1), width / 2, by + 48);
    p.font = '11px ' + monoFont;
    p.fillStyle = '#a6a9b0';
    p.fillText(`of ${countIn.total}`, width / 2, by + 70);
  }
}

export { drawLandscapes, drawRibbon, drawPianoRoll };
