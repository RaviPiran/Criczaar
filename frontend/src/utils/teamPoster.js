// Draws a Daylight Stadium "OFFICIAL SQUAD ANNOUNCEMENT" Poster (PNG)
// with bright silver stadium arena, team-color jersey silhouettes, chamfered cards,
// cricket helmet + ball + stumps props, and player mobile numbers.

const CARD_W = 196;
const CARD_H = 264;
const GAP = 16;
const PAD = 42;
const HEADER_H = 168;
const FOOTER_H = 104;

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function hexToRgb(hex) {
  const clean = (hex || '#DC2626').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (isNaN(num)) return '220, 38, 38';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function drawChamferedRect(ctx, x, y, w, h, cut = 12) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawJerseySilhouette(ctx, x, y, w, h, accent, teamInitial) {
  const cx = x + w / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Dark head & neck silhouette
  ctx.fillStyle = '#0B0F19';
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.29, w * 0.145, w * 0.175, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - w * 0.06, y + h * 0.4, w * 0.12, h * 0.11);

  // Jersey torso
  const torsoGrad = ctx.createLinearGradient(x, y + h * 0.48, x + w, y + h);
  torsoGrad.addColorStop(0, '#181E2C');
  torsoGrad.addColorStop(0.55, '#111622');
  torsoGrad.addColorStop(1, accent);

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.44, y + h);
  ctx.lineTo(cx - w * 0.36, y + h * 0.56);
  ctx.quadraticCurveTo(cx, y + h * 0.46, cx + w * 0.36, y + h * 0.56);
  ctx.lineTo(cx + w * 0.44, y + h);
  ctx.closePath();
  ctx.fill();

  // Team-color shoulder stripes
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.36, y + h * 0.56);
  ctx.lineTo(cx - w * 0.18, y + h * 0.51);
  ctx.lineTo(cx - w * 0.25, y + h * 0.72);
  ctx.lineTo(cx - w * 0.4, y + h * 0.76);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + w * 0.36, y + h * 0.56);
  ctx.lineTo(cx + w * 0.18, y + h * 0.51);
  ctx.lineTo(cx + w * 0.25, y + h * 0.72);
  ctx.lineTo(cx + w * 0.4, y + h * 0.76);
  ctx.closePath();
  ctx.fill();

  // V-neck collar
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, y + h * 0.49);
  ctx.lineTo(cx, y + h * 0.57);
  ctx.lineTo(cx + 14, y + h * 0.49);
  ctx.stroke();

  // Small team chest crest
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx + 22, y + h * 0.65, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 9px "Outfit", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(teamInitial, cx + 22, y + h * 0.655);

  ctx.restore();
}

function drawCricketHelmetAndBall(ctx, x, y, accent) {
  ctx.save();
  // Soft shadow on grass
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x + 56, y + 76, 54, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Helmet dome
  const domeGrad = ctx.createRadialGradient(x + 36, y + 18, 6, x + 46, y + 32, 48);
  domeGrad.addColorStop(0, '#EF4444');
  domeGrad.addColorStop(0.55, accent);
  domeGrad.addColorStop(1, '#450A0A');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(x + 48, y + 36, 36, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(x + 82, y + 52);
  ctx.quadraticCurveTo(x + 48, y + 58, x + 12, y + 48);
  ctx.closePath();
  ctx.fill();

  // Visor peak
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(x + 56, y + 44);
  ctx.lineTo(x + 96, y + 48);
  ctx.lineTo(x + 86, y + 54);
  ctx.lineTo(x + 52, y + 50);
  ctx.closePath();
  ctx.fill();

  // Face grill bars
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 56, y + 48); ctx.lineTo(x + 88, y + 56);
  ctx.moveTo(x + 54, y + 58); ctx.lineTo(x + 86, y + 66);
  ctx.moveTo(x + 52, y + 68); ctx.lineTo(x + 80, y + 74);
  ctx.moveTo(x + 68, y + 48); ctx.lineTo(x + 64, y + 74);
  ctx.moveTo(x + 80, y + 52); ctx.lineTo(x + 76, y + 73);
  ctx.stroke();

  // Red cricket ball beside helmet
  const bx = x + 32, by = y + 72, br = 18;
  const ballGrad = ctx.createRadialGradient(bx - 5, by - 5, 2, bx, by, br);
  ballGrad.addColorStop(0, '#F87171');
  ballGrad.addColorStop(0.55, '#B91C1C');
  ballGrad.addColorStop(1, '#450A0A');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.arc(bx, by, br - 3, -0.6, 1.1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawStumpsProp(ctx, x, y) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 28, y + 96, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3 Wooden Stumps
  for (let i = 0; i < 3; i++) {
    const sx = x + i * 20;
    const stumpGrad = ctx.createLinearGradient(sx, y, sx + 9, y);
    stumpGrad.addColorStop(0, '#FDE68A');
    stumpGrad.addColorStop(0.5, '#D97706');
    stumpGrad.addColorStop(1, '#78350F');
    ctx.fillStyle = stumpGrad;
    ctx.fillRect(sx, y + 8, 9, 88);
  }

  // Bails
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(x - 1, y + 4, 22, 4);
  ctx.fillRect(x + 25, y + 4, 22, 4);
  ctx.restore();
}

async function drawPlayerCard(ctx, x, y, player, accent, accentRgb, teamInitial) {
  ctx.save();

  // Outer chamfered clip
  drawChamferedRect(ctx, x, y, CARD_W, CARD_H, 12);
  ctx.clip();

  // Smoky daylight studio card backdrop
  const cardBg = ctx.createLinearGradient(x, y, x, y + CARD_H);
  cardBg.addColorStop(0, '#E2E8F0');
  cardBg.addColorStop(0.55, '#F8FAFC');
  cardBg.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = cardBg;
  ctx.fillRect(x, y, CARD_W, CARD_H);

  // Subtle ambient team-color smoke glow at bottom
  const smoke = ctx.createRadialGradient(
    x + CARD_W / 2,
    y + CARD_H - 40,
    10,
    x + CARD_W / 2,
    y + CARD_H - 40,
    CARD_W * 0.75
  );
  smoke.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
  smoke.addColorStop(1, 'rgba(241, 245, 249, 0)');
  ctx.fillStyle = smoke;
  ctx.fillRect(x, y, CARD_W, CARD_H);

  // Player photo or team-jersey silhouette
  const img = player.photo ? await loadImage(player.photo) : null;
  if (img) {
    const photoAreaH = CARD_H - 58;
    const scale = Math.max(CARD_W / img.width, photoAreaH / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    const drawX = x + (CARD_W - iw) / 2;
    const drawY = y + Math.min(0, (photoAreaH - ih) * 0.1);
    ctx.drawImage(img, drawX, drawY, iw, ih);
  } else {
    drawJerseySilhouette(ctx, x, y + 12, CARD_W, CARD_H - 64, accent, teamInitial);
  }

  // Top-left Role Pill (like "BATSMAN" in reference)
  if (player.role) {
    const rLabel = player.role.toUpperCase();
    ctx.font = '800 9.5px "JetBrains Mono", monospace';
    const rw = Math.min(ctx.measureText(rLabel).width + 14, CARD_W - 44);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x + 8, y + 8, rw, 19);
    ctx.fillStyle = accent;
    ctx.fillRect(x + 8, y + 8, 3, 19);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(rLabel, x + 15, y + 18, rw - 10);
  }

  // Top-right Captain / VC badge
  if (player.tag) {
    const label = player.tag === '(C)' ? 'C' : player.tag === '(VC)' ? 'VC' : player.tag;
    ctx.fillStyle = accent;
    ctx.fillRect(x + CARD_W - 30, y + 8, 22, 19);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 11px "Outfit", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + CARD_W - 19, y + 18);
  }

  // Bottom angled dark + team-color nameplate
  const plateTop = y + CARD_H - 64;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(x, plateTop + 8);
  ctx.lineTo(x + CARD_W, plateTop - 4);
  ctx.lineTo(x + CARD_W, y + CARD_H);
  ctx.lineTo(x, y + CARD_H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0B0F1A';
  ctx.beginPath();
  ctx.moveTo(x, plateTop + 13);
  ctx.lineTo(x + CARD_W, plateTop + 2);
  ctx.lineTo(x + CARD_W, y + CARD_H);
  ctx.lineTo(x, y + CARD_H);
  ctx.closePath();
  ctx.fill();

  // Player Name + Mobile Number
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const maxW = CARD_W - 16;
  const rawName = (player.name || 'PLAYER').toUpperCase();
  const words = rawName.split(' ');
  const first = words[0] || '';
  const rest = words.slice(1).join(' ');

  if (player.phone) {
    ctx.fillStyle = '#FFFFFF';
    if (rest) {
      ctx.font = '800 15px "Outfit", "Inter", Arial, sans-serif';
      ctx.fillText(`${first} ${rest}`, x + CARD_W / 2, y + CARD_H - 28, maxW);
    } else {
      ctx.font = '800 17px "Outfit", "Inter", Arial, sans-serif';
      ctx.fillText(first, x + CARD_W / 2, y + CARD_H - 28, maxW);
    }
    ctx.fillStyle = '#34D399';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(player.phone, x + CARD_W / 2, y + CARD_H - 10, maxW);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "Outfit", "Inter", Arial, sans-serif';
    ctx.fillText(rawName, x + CARD_W / 2, y + CARD_H - 19, maxW);
  }

  ctx.restore();

  // White outer frame + dark hairline bevel
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  drawChamferedRect(ctx, x, y, CARD_W, CARD_H, 12);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  drawChamferedRect(ctx, x + 1.5, y + 1.5, CARD_W - 3, CARD_H - 3, 11);
  ctx.stroke();
  ctx.restore();
}

export async function downloadTeamCard(team, room = null) {
  try {
    await Promise.all([
      document.fonts.load('900 58px Outfit'),
      document.fonts.load('800 20px Outfit'),
      document.fonts.load('700 12px "JetBrains Mono"'),
    ]);
    await document.fonts.ready;
  } catch { /* ignore */ }

  const accent = team.color || '#DC2626';
  const accentRgb = hexToRgb(accent);
  const teamInitial = (team.name || 'T')[0].toUpperCase();
  const tournamentName = (room?.tournament?.name || room?.name || 'CRICZAAR').toUpperCase();
  const tournamentLogoSrc = room?.tournament?.logo || '';

  const squad = (team.players || [])
    .filter(e => e.player)
    .map(e => ({
      name: e.player.name || '—',
      phone: e.player.phone || '',
      photo: e.player.photo || '',
      role: e.player.role || '',
      tag: e.isCaptain ? '(C)' : e.isViceCaptain ? '(VC)' : '',
    }));

  const COLS = squad.length <= 6 ? 3 : squad.length <= 8 ? 4 : 5;
  const rows = Math.max(1, Math.ceil(squad.length / COLS));

  const gridW = COLS * CARD_W + (COLS - 1) * GAP;
  const gridH = rows * CARD_H + (rows - 1) * GAP;

  const W = Math.max(960, gridW + PAD * 2);
  const H = HEADER_H + gridH + FOOTER_H;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // ── 1. DAYLIGHT SILVER STADIUM BACKGROUND ──────────────────────────────────
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, '#FFFFFF');
  skyGrad.addColorStop(0.5, '#E2E8F0');
  skyGrad.addColorStop(0.84, '#CBD5E1');
  skyGrad.addColorStop(1, '#14532D');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle stadium bowl curve & floodlights on left & right
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.48);
  ctx.quadraticCurveTo(W / 2, H * 0.62, W, H * 0.48);
  ctx.lineTo(W, H - 70);
  ctx.lineTo(0, H - 70);
  ctx.closePath();
  ctx.fill();

  // Floodlight towers silhouettes
  [65, W - 65].forEach((fx) => {
    const lg = ctx.createRadialGradient(fx, 130, 6, fx, 130, 220);
    lg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    lg.addColorStop(0.4, 'rgba(226, 232, 240, 0.4)');
    lg.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  });

  // Green stadium grass along bottom
  const turfGrad = ctx.createLinearGradient(0, H - 82, 0, H);
  turfGrad.addColorStop(0, 'rgba(22, 163, 74, 0)');
  turfGrad.addColorStop(0.45, '#16A34A');
  turfGrad.addColorStop(1, '#14532D');
  ctx.fillStyle = turfGrad;
  ctx.fillRect(0, H - 82, W, 82);

  // Team-color diagonal corner ribbon accents
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W - 110, 0); ctx.lineTo(W, 110);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, H * 0.42); ctx.lineTo(68, H * 0.56); ctx.lineTo(0, H * 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W, H * 0.42); ctx.lineTo(W - 68, H * 0.56); ctx.lineTo(W, H * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // ── 2. TOP-LEFT TOURNAMENT / CRICZAAR BRAND ────────────────────────────────
  const tLogoImg = await loadImage(tournamentLogoSrc);
  const tX = 36, tY = 26;
  if (tLogoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(tX + 24, tY + 24, 24, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const sc = Math.max(48 / tLogoImg.width, 48 / tLogoImg.height);
    const lw = tLogoImg.width * sc, lh = tLogoImg.height * sc;
    ctx.drawImage(tLogoImg, tX + 24 - lw / 2, tY + 24 - lh / 2, lw, lh);
    ctx.restore();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tX + 24, tY + 24, 25, 0, Math.PI * 2); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '800 13px "Outfit", Arial, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(tournamentName, tX + 58, tY + 22, 160);
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('AUCTION EDITION', tX + 58, tY + 38);
  } else {
    ctx.textAlign = 'left';
    ctx.font = '900 16px "Outfit", Arial, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText('CRICZAAR', tX, tY + 22);
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('AUCTION EDITION', tX, tY + 36);
  }

  // ── 3. CENTER HEADER: OFFICIAL SQUAD ANNOUNCEMENT + TEAM NAME + LOGO ───────
  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('O F F I C I A L   S Q U A D   A N N O U N C E M E N T', cx, 38);

  // Team Name (Split into accent first word + dark remaining words) + Team Logo
  const teamLogoImg = await loadImage(team.logo);
  const nameWords = (team.name || 'TEAM').toUpperCase().split(' ');
  const firstWord = nameWords[0] || '';
  const restWords = nameWords.slice(1).join(' ');

  ctx.font = '900 italic 54px "Outfit", "Inter", Arial, sans-serif';
  const w1 = ctx.measureText(firstWord).width;
  const w2 = restWords ? ctx.measureText(restWords).width : 0;
  const logoSpace = 72;
  const totalTitleW = w1 + (w2 ? w2 + 10 : 0) + logoSpace;
  const startTitleX = cx - totalTitleW / 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.fillText(firstWord, startTitleX, 96);

  if (restWords) {
    ctx.fillStyle = '#0F172A';
    ctx.fillText(restWords, startTitleX + w1 + 8, 96);
  }

  // Team Crest next to Team Name
  const crestCx = startTitleX + w1 + (w2 ? w2 + 10 : 0) + 42;
  const crestCy = 76;
  const crestR = 28;
  ctx.save();
  ctx.beginPath();
  ctx.arc(crestCx, crestCy, crestR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (teamLogoImg) {
    const sc = Math.max((crestR * 2) / teamLogoImg.width, (crestR * 2) / teamLogoImg.height);
    const lw = teamLogoImg.width * sc, lh = teamLogoImg.height * sc;
    ctx.drawImage(teamLogoImg, crestCx - lw / 2, crestCy - lh / 2, lw, lh);
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(crestCx - crestR, crestCy - crestR, crestR * 2, crestR * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 26px "Outfit", Arial, sans-serif';
    ctx.fillText(teamInitial, crestCx, crestCy + 2);
  }
  ctx.restore();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(crestCx, crestCy, crestR + 2, 0, Math.PI * 2); ctx.stroke();

  // Tapered Team-Color Brush Banner: "X PLAYERS LOCKED IN"
  const banW = 360;
  const banH = 30;
  const banX = cx - banW / 2;
  const banY = 112;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(banX + 14, banY);
  ctx.lineTo(banX + banW, banY);
  ctx.lineTo(banX + banW - 14, banY + banH);
  ctx.lineTo(banX, banY + banH);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 italic 16px "Outfit", Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${squad.length} PLAYERS LOCKED IN`, cx, banY + banH / 2 + 1);

  // ── 4. PLAYER CARDS GRID (CENTERED ROWS) ───────────────────────────────────
  const gridStartX = (W - gridW) / 2;
  const gridStartY = HEADER_H;

  for (let i = 0; i < squad.length; i++) {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    const isLastRow = row === rows - 1;
    const itemsInRow = isLastRow ? squad.length - row * COLS : COLS;
    const rowW = itemsInRow * CARD_W + (itemsInRow - 1) * GAP;
    const rowX = gridStartX + (gridW - rowW) / 2;

    const px = rowX + col * (CARD_W + GAP);
    const py = gridStartY + row * (CARD_H + GAP);
    await drawPlayerCard(ctx, px, py, squad[i], accent, accentRgb, teamInitial);
  }

  // ── 5. CRICKET PROPS & FOOTER BAR ──────────────────────────────────────────
  drawCricketHelmetAndBall(ctx, 28, H - 96, accent);
  drawStumpsProp(ctx, W - 94, H - 110);

  const roleCounts = squad.reduce((acc, p) => {
    const r = (p.role || '').toLowerCase();
    if (r.includes('bat')) acc.bat++;
    else if (r.includes('bowl')) acc.bowl++;
    else if (r.includes('all')) acc.all++;
    else if (r.includes('keep') || r.includes('wk')) acc.wk++;
    return acc;
  }, { bat: 0, bowl: 0, all: 0, wk: 0 });

  // Frosted White Role Count Pill Bar
  const pillW = Math.min(540, W - 360);
  const pillH = 38;
  const pillX = cx - pillW / 2 - 40;
  const pillY = H - 56;

  drawChamferedRect(ctx, pillX, pillY, pillW, pillH, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.fillStyle = '#0F172A';
  ctx.fillText(
    `BAT: ${roleCounts.bat}   |   BOWL: ${roleCounts.bowl}   |   ALL-ROUNDER: ${roleCounts.all}   |   WK: ${roleCounts.wk}`,
    pillX + pillW / 2,
    pillY + pillH / 2 + 1,
    pillW - 20
  );

  // Angled "POWERED BY CRICZAAR" ribbon
  const pW = 210;
  const pH = 44;
  const pX = W - pW - 110;
  const pY = H - 59;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(pX + 14, pY);
  ctx.lineTo(pX + pW, pY);
  ctx.lineTo(pX + pW - 10, pY + pH);
  ctx.lineTo(pX, pY + pH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11.5px "JetBrains Mono", monospace';
  ctx.fillText('POWERED BY CRICZAAR', pX + pW / 2 + 2, pY + pH / 2 + 1);

  // Download PNG
  const blob = await new Promise(res => canvas.toBlob(res, 'image/png', 1));
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(team.name || 'team').replace(/\s+/g, '_')}_squad_poster.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
