/* ============================================================
   SIGNAL // HH GOA 2026 — canvas rendering engine
   Shared by studio.html (full editor) and index.html (demo preview)
   ============================================================ */

const THEMES = [
  { id:'sunset', name:'Sunset Signal', bgDeep:'#07231A', bgDeep2:'#0B2E22', gold:'#E7B75E', goldDk:'#B4863A', cream:'#F4ECD8', coral:'#FF6B4A', signal:'#7CF29C', ink:'#08150F' },
  { id:'reef',   name:'Deep Reef',     bgDeep:'#04141F', bgDeep2:'#082234', gold:'#57C7D6', goldDk:'#2C7C89', cream:'#EAF6F6', coral:'#FF9F6B', signal:'#7CF2D0', ink:'#030F16' },
  { id:'papaya', name:'Papaya Pop',    bgDeep:'#2B0F08', bgDeep2:'#3D160B', gold:'#FFB454', goldDk:'#C97A22', cream:'#FFF3E4', coral:'#FF4F81', signal:'#FFE07D', ink:'#1C0805' },
  { id:'noir',   name:'Monsoon Noir',  bgDeep:'#070707', bgDeep2:'#111111', gold:'#D9D9D9', goldDk:'#8A8A8A', cream:'#F2F2F2', coral:'#FF5C4D', signal:'#8CFF7A', ink:'#050505' },
  { id:'sand',   name:'Terminal Sand', bgDeep:'#EFE4C8', bgDeep2:'#F6EEDA', gold:'#B4863A', goldDk:'#8A6528', cream:'#241A0E', coral:'#C74A32', signal:'#2F7A4F', ink:'#F6EEDA', light:true },
  { id:'neon',   name:'Neon Reef Night', bgDeep:'#12042A', bgDeep2:'#1C0A3D', gold:'#FFD166', goldDk:'#B98F2E', cream:'#F1E9FF', coral:'#FF3E8E', signal:'#5CF2FF', ink:'#0A0116' }
];
function getTheme(id){ return THEMES.find(t=>t.id===id) || THEMES[0]; }

const FONT_DISPLAY = 'Anton';
const FONT_MONO = 'Space Mono';

/* ---------- generic helpers ---------- */
function roundRectPath(c,x,y,w,h,r){
  if(typeof r === 'number') r = {tl:r,tr:r,br:r,bl:r};
  c.beginPath();
  c.moveTo(x+r.tl,y);
  c.lineTo(x+w-r.tr,y);
  c.arcTo(x+w,y,x+w,y+r.tr,r.tr);
  c.lineTo(x+w,y+h-r.br);
  c.arcTo(x+w,y+h,x+w-r.br,y+h,r.br);
  c.lineTo(x+r.bl,y+h);
  c.arcTo(x,y+h,x,y+h-r.bl,r.bl);
  c.lineTo(x,y+r.tl);
  c.arcTo(x,y,x+r.tl,y,r.tl);
  c.closePath();
}

function drawArcText(c, str, cx, cy, radius, startAngle, font, color, letterSpacingPx){
  c.save();
  c.font = font; c.fillStyle = color; c.textBaseline='middle'; c.textAlign='center';
  c.translate(cx, cy); c.rotate(startAngle);
  for (let i=0;i<str.length;i++){
    const ch = str[i];
    const w = c.measureText(ch).width + (letterSpacingPx||0);
    const ang = w / radius;
    c.rotate(ang/2);
    c.save(); c.translate(0, -radius); c.rotate(Math.PI/2); c.fillText(ch, 0, 0); c.restore();
    c.rotate(ang/2);
  }
  c.restore();
}
function measureArcWidth(c, str, radius, font, letterSpacingPx){
  c.save(); c.font = font;
  let total = 0;
  for(const ch of str) total += (c.measureText(ch).width + (letterSpacingPx||0)) / radius;
  c.restore();
  return total;
}

function coverParams(img, boxW, boxH, userScale, panX, panY){
  const base = Math.max(boxW/img.width, boxH/img.height);
  const scale = base * userScale;
  const drawW = img.width*scale, drawH = img.height*scale;
  let x = (boxW-drawW)/2 + panX;
  let y = (boxH-drawH)/2 + panY;
  const minX = Math.min(0, boxW-drawW), maxX = 0;
  const minY = Math.min(0, boxH-drawH), maxY = 0;
  x = Math.max(minX, Math.min(maxX, x));
  y = Math.max(minY, Math.min(maxY, y));
  return {x,y,drawW,drawH};
}

function drawPhotoInCircle(c, photo, cx, cy, r, theme){
  c.save();
  c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.clip();
  if(photo && photo.img){
    const p = coverParams(photo.img, r*2, r*2, photo.scale, photo.panX, photo.panY);
    c.drawImage(photo.img, cx-r+p.x, cy-r+p.y, p.drawW, p.drawH);
  } else {
    c.fillStyle = theme.bgDeep2; c.fillRect(cx-r,cy-r,r*2,r*2);
    c.fillStyle = theme.gold; c.globalAlpha=.5;
    c.font = `${r*0.5}px ${FONT_DISPLAY}`; c.textAlign='center'; c.textBaseline='middle';
    c.fillText('?', cx, cy+r*0.05);
    c.globalAlpha=1;
  }
  c.restore();
}

function dashedRing(c, cx, cy, r, color, dash, width, rotation){
  c.save(); c.translate(cx,cy); c.rotate(rotation||0);
  c.beginPath(); c.arc(0,0,r,0,Math.PI*2);
  c.setLineDash(dash||[3,10]); c.lineWidth = width||2; c.strokeStyle = color; c.globalAlpha=.55; c.stroke();
  c.restore();
}

function goldRing(c,cx,cy,r,width,theme){
  const grad = c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
  grad.addColorStop(0, theme.gold); grad.addColorStop(.5, '#FFE3A3'); grad.addColorStop(1, theme.goldDk);
  c.save();
  c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.lineWidth = width; c.strokeStyle = grad; c.stroke();
  c.restore();
}

function blip(c,x,y,r,color){
  c.save(); c.shadowColor = color; c.shadowBlur = 18;
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle = color; c.fill();
  c.restore();
}

function sunIcon(c,x,y,size,theme){
  c.save(); c.translate(x,y);
  const rOuter = size*0.62, rInner = size*0.34;
  c.strokeStyle = theme.gold; c.lineWidth = size*0.07; c.lineCap='round';
  for(let i=0;i<10;i++){
    const a = (Math.PI*2/10)*i;
    c.beginPath();
    c.moveTo(Math.cos(a)*rInner*1.35, Math.sin(a)*rInner*1.35);
    c.lineTo(Math.cos(a)*rOuter, Math.sin(a)*rOuter);
    c.stroke();
  }
  c.beginPath(); c.arc(0,0,rInner,0,Math.PI*2);
  const g = c.createRadialGradient(0,0,0,0,0,rInner);
  g.addColorStop(0,'#FFE3A3'); g.addColorStop(1,theme.gold);
  c.fillStyle = g; c.fill();
  c.restore();
}

function devanagariSticker(c,x,y,r,rot,theme){
  c.save(); c.translate(x,y); c.rotate(rot||0);
  c.beginPath(); c.arc(0,0,r,0,Math.PI*2);
  c.fillStyle = theme.cream; c.fill();
  c.lineWidth = 3; c.strokeStyle = theme.coral; c.stroke();
  c.fillStyle = theme.coral;
  c.font = `700 ${r*0.62}px ${FONT_DISPLAY}, sans-serif`;
  c.textAlign='center'; c.textBaseline='middle';
  c.fillText('गोवा', 0, r*0.06);
  c.restore();
}

function stampSeal(c,x,y,r,theme,label1,label2){
  c.save(); c.translate(x,y); c.rotate(-0.26);
  c.beginPath(); c.arc(0,0,r,0,Math.PI*2);
  c.lineWidth=4; c.strokeStyle=theme.coral; c.globalAlpha=.9; c.stroke();
  c.beginPath(); c.arc(0,0,r-9,0,Math.PI*2);
  c.setLineDash([2,5]); c.lineWidth=1.6; c.stroke(); c.setLineDash([]);
  c.globalAlpha=1;
  c.fillStyle=theme.coral; c.textAlign='center';
  c.font = `700 ${r*0.16}px ${FONT_MONO}, monospace`;
  c.fillText(label1, 0, -r*0.08);
  c.font = `700 ${r*0.22}px ${FONT_MONO}, monospace`;
  c.fillText(label2, 0, r*0.22);
  c.restore();
}

function bgWash(c,w,h,theme){
  const g = c.createRadialGradient(w*0.5,h*0.32,10,w*0.5,h*0.32,Math.max(w,h)*0.85);
  g.addColorStop(0, theme.bgDeep2); g.addColorStop(1, theme.bgDeep);
  c.fillStyle = g; c.fillRect(0,0,w,h);
  duskHalftone(c,w,h,theme);
  c.save(); c.globalAlpha = theme.light? .18:.12;
  for(let i=0;i<4;i++){
    c.beginPath(); c.arc(-60,-40, 140+i*90, 0, Math.PI*2);
    c.strokeStyle = theme.signal; c.lineWidth = 1.4; c.stroke();
  }
  c.restore();
  const vg = c.createRadialGradient(w/2,h*0.45,h*0.35,w/2,h*0.45,h*0.75);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1, theme.light? 'rgba(0,0,0,0.12)':'rgba(0,0,0,0.55)');
  c.fillStyle = vg; c.fillRect(0,0,w,h);
  // hand-drawn palm silhouettes anchoring the bottom corners — the single most
  // recognisable "this is Goa, not a generic badge" cue
  palmDoodle(c, w*0.055, h*0.985, w*0.00072, theme, false);
  palmDoodle(c, w*0.955, h*0.985, w*0.00072, theme, true);
}

function ribbon(c, w, h, y0, hgt, big, small, theme){
  c.save();
  // hand-torn top edge instead of a clean machine rounded-rect
  const teeth = 26, toothW = w/teeth;
  c.beginPath();
  c.moveTo(0, y0+10);
  let seedX = 0;
  for(let i=0;i<=teeth;i++){
    const jitter = (Math.sin(i*12.9898)*43758.5453) % 1;
    const j = (jitter - Math.floor(jitter)) * 9 - 4.5;
    c.lineTo(seedX, y0 + Math.max(2, 9+j));
    seedX += toothW;
  }
  c.lineTo(w, y0+hgt); c.lineTo(0, y0+hgt); c.closePath();
  c.fillStyle = theme.cream; c.fill();
  c.save(); c.clip();
  c.fillStyle = theme.gold; c.fillRect(0,y0,w,7);
  c.restore();

  c.fillStyle = theme.light ? theme.bgDeep : theme.ink;
  c.textAlign='center';
  const bigTxt = big.toUpperCase();
  const bigFont = `${hgt*0.34}px ${FONT_DISPLAY}, sans-serif`;
  const bigSize = fitFontSize(c, bigTxt, w*0.86, hgt*0.34, hgt*0.16, '', `${FONT_DISPLAY}, sans-serif`);
  c.font = `${bigSize}px ${FONT_DISPLAY}, sans-serif`;
  c.fillText(bigTxt, w/2, y0+hgt*0.56);
  if(small){
    c.font = `700 ${hgt*0.12}px ${FONT_MONO}, monospace`;
    c.fillStyle = theme.coral;
    c.fillText(small, w/2, y0+hgt*0.84);
  }
  c.restore();
}

function pill(c,text,x,y,font,padX,padY,fg,bg,border){
  c.font = font;
  const tw = c.measureText(text).width;
  const w = tw + padX*2, h = padY*2 + 34;
  roundRectPath(c,x,y,w,h,h/2);
  c.fillStyle = bg; c.fill();
  if(border){ c.lineWidth=1.4; c.strokeStyle=border; c.stroke(); }
  c.fillStyle = fg; c.textBaseline='middle'; c.textAlign='left';
  c.fillText(text, x+padX, y+h/2+1);
  return w;
}

/* ---------- auto-fit text: shrinks font until it fits maxWidth, so long
   names/titles never collide with the ring, ribbon, or neighbouring lines ---------- */
function fitFontSize(c, text, maxWidth, startPx, minPx, weight, family){
  let size = startPx;
  while(size > minPx){
    c.font = `${weight||''} ${size}px ${family}`.trim();
    if(c.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

/* ---------- hand-drawn palm doodle — organic bezier silhouette, not a clip-art icon ---------- */
function palmDoodle(c, x, y, scale, theme, flip){
  c.save();
  c.translate(x,y);
  c.scale((flip?-1:1)*scale, scale);
  c.globalAlpha = .5;
  c.fillStyle = theme.gold;
  // trunk — slightly curved
  c.beginPath();
  c.moveTo(-4,0);
  c.bezierCurveTo(-10,-30,4,-55,2,-78);
  c.lineTo(10,-78);
  c.bezierCurveTo(10,-54,18,-28,8,0);
  c.closePath(); c.fill();
  // fronds — five asymmetric hand-drawn leaves
  const fronds = [
    {a:-2.4, len:46, curve:22}, {a:-1.55,len:52, curve:14},
    {a:-0.9, len:40, curve:-10}, {a:-0.25,len:50, curve:-20},
    {a:0.5,  len:34, curve:-28}
  ];
  fronds.forEach(f=>{
    c.save();
    c.translate(6,-78);
    c.rotate(f.a);
    c.beginPath();
    c.moveTo(0,0);
    c.quadraticCurveTo(f.len*0.5, -8+f.curve*0.2, f.len, f.curve);
    c.quadraticCurveTo(f.len*0.5, 4+f.curve*0.2, 0,6);
    c.closePath();
    c.fill();
    c.restore();
  });
  c.restore();
}

/* ---------- Goa dusk wash + halftone dots — replaces the flat single-gradient AI-poster look ---------- */
function duskHalftone(c,w,h,theme){
  // warm sunrise/sunset glow low over the horizon, like the real hhgoa.com hero art
  const sun = c.createRadialGradient(w*0.5,h*0.06,4,w*0.5,h*0.06,w*0.62);
  sun.addColorStop(0,'rgba(255,138,91,.22)');
  sun.addColorStop(.5,'rgba(255,94,126,.10)');
  sun.addColorStop(1,'rgba(255,94,126,0)');
  c.fillStyle = sun; c.fillRect(0,0,w,h);

  // halftone dot band, masked to the upper-middle so it reads as a printed poster texture
  c.save();
  c.globalAlpha = theme.light ? .16 : .1;
  const step = 20;
  for(let yy=0; yy<h*0.6; yy+=step){
    for(let xx=0; xx<w; xx+=step){
      const distFromCenter = Math.hypot(xx-w*0.5, yy-h*0.28)/(w*0.55);
      if(distFromCenter>1) continue;
      const rr = Math.max(0.4, 2.2*(1-distFromCenter));
      c.beginPath(); c.arc(xx,yy,rr,0,Math.PI*2); c.fillStyle=theme.gold; c.fill();
    }
  }
  c.restore();
}

/* ================= BUILDER TITLE GEN ================= */
const TITLE_PREFIX = ['Chief','Head of','Director of','Minister of','VP of','Resident'];
const TITLE_MID = ['Vibes','Uptime','Chaos','Signal','Shipping','Late-Night Commits','Beach Deploys','Zero-to-One','Scope Creep','Hot Takes','Merge Conflicts','Sunset Standups'];
function hashStr(s){ let h=0; for(let i=0;i<s.length;i++){ h=(h<<5)-h+s.charCodeAt(i); h|=0; } return Math.abs(h); }
function genTitle(seedBase, seedExtra){
  const h = hashStr((seedBase||'builder') + Math.random());
  const p = TITLE_PREFIX[h % TITLE_PREFIX.length];
  const m = TITLE_MID[(h>>3) % TITLE_MID.length];
  return `${p} ${m}`;
}
function genIdNum(seedBase){
  const h = hashStr((seedBase||'builder')+'x');
  return 'HHG-2026-' + String(h%9000+1000);
}

/* ================= RENDER: PFP ================= */
function renderPFP(ctx, w, h, theme, photo){
  bgWash(ctx,w,h,theme);
  const cx=w/2, cy=h*0.44, r=w*0.335;
  dashedRing(ctx,cx,cy,r+34,theme.signal,[2,14],2.5, 0.15);
  dashedRing(ctx,cx,cy,r+58,theme.gold,[1,20],1.5, -.4);
  drawPhotoInCircle(ctx,photo,cx,cy,r,theme);
  goldRing(ctx,cx,cy,r,14,theme);
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r-9,0,Math.PI*2); ctx.lineWidth=2; ctx.strokeStyle=theme.light?'rgba(0,0,0,.25)':'rgba(244,236,216,.5)'; ctx.stroke(); ctx.restore();
  const blipAngle = -0.7;
  blip(ctx, cx+Math.cos(blipAngle)*(r+58), cy+Math.sin(blipAngle)*(r+58), 9, theme.signal);
  const arcR = r+96;
  const txt = 'HACKER HOUSE  ·  GOA 2026';
  const font = `700 30px ${FONT_MONO}, monospace`;
  const width = measureArcWidth(ctx, txt, arcR, font, 3);
  drawArcText(ctx, txt, cx, cy, arcR, -Math.PI/2 - width/2, font, theme.gold, 3);
  sunIcon(ctx, w*0.115, h*0.09, w*0.09, theme);
  devanagariSticker(ctx, w*0.89, h*0.09, w*0.052, -0.14, theme);
  ribbon(ctx, w, h, h*0.795, h*0.205, '#FrameInGoa', '28 – 31 OCT 2026   ·   GOA, INDIA', theme);
}

/* ================= RENDER: CARD ================= */
function renderCard(ctx, w, h, theme, photo, fields){
  bgWash(ctx,w,h,theme);
  ctx.save();
  roundRectPath(ctx, w*0.055,h*0.033,w*0.89,h*0.05,14);
  ctx.fillStyle= theme.light? 'rgba(0,0,0,.05)':'rgba(0,0,0,.32)'; ctx.fill();
  ctx.strokeStyle='rgba(231,183,94,.3)'; ctx.lineWidth=1; ctx.stroke();
  const dotY = h*0.033+h*0.025;
  [theme.coral,theme.gold,theme.signal].forEach((c,i)=>{
    ctx.beginPath(); ctx.arc(w*0.08+i*22, dotY, 6, 0, Math.PI*2); ctx.fillStyle=c; ctx.fill();
  });
  ctx.font = `15px ${FONT_MONO}, monospace`;
  ctx.fillStyle='rgba(231,183,94,.85)'; ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.fillText('signal://hhgoa_2026', w*0.925, dotY);
  ctx.restore();

  const cx=w/2, cy=h*0.245, r=w*0.185;
  dashedRing(ctx,cx,cy,r+22,theme.signal,[2,12],2, .3);
  drawPhotoInCircle(ctx,photo,cx,cy,r,theme);
  goldRing(ctx,cx,cy,r,11,theme);
  blip(ctx, cx+r*0.94, cy-r*0.94, 8, theme.signal);

  ctx.textAlign='center';
  ctx.font = `15px ${FONT_MONO}, monospace`;
  ctx.fillStyle=theme.signal;
  ctx.save(); ctx.letterSpacing='4px'; ctx.fillText('BUILDER ID', cx, cy+r+52); ctx.restore();

  const name = (fields.name || 'Your Name Here').toUpperCase();
  const nameSize = fitFontSize(ctx, name, w*0.84, 62, 30, '', `${FONT_DISPLAY}, sans-serif`);
  ctx.font = `${nameSize}px ${FONT_DISPLAY}, sans-serif`;
  ctx.fillStyle = theme.cream;
  ctx.fillText(name, cx, cy+r+122);

  const title = `✦ ${(fields.title || genTitle(fields.name)).toUpperCase()} ✦`;
  const titleSize = fitFontSize(ctx, title, w*0.8, 20, 13, '700', `${FONT_MONO}, monospace`);
  ctx.font = `700 ${titleSize}px ${FONT_MONO}, monospace`;
  ctx.fillStyle = theme.gold;
  ctx.fillText(title, cx, cy+r+165);

  const divY = cy+r+205;
  ctx.strokeStyle='rgba(231,183,94,.4)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(w*0.09,divY); ctx.lineTo(w*0.91,divY); ctx.stroke();
  ctx.save(); ctx.translate(w/2,divY); ctx.rotate(Math.PI/4); ctx.fillStyle=theme.gold; ctx.fillRect(-6,-6,12,12); ctx.restore();

  let sy = divY+42;
  ctx.textAlign='left';
  ctx.font = `14px ${FONT_MONO}, monospace`;
  ctx.fillStyle = theme.signal;
  ctx.save(); ctx.letterSpacing='3px'; ctx.fillText('STACK', w*0.09, sy); ctx.restore();
  sy += 34;
  const stackItems = (fields.stack || 'PYTHON, REACT, FIGMA').split(',').map(s=>s.trim()).filter(Boolean).slice(0,8);
  let px = w*0.09, py = sy;
  const chipFont = `700 16px ${FONT_MONO}, monospace`;
  ctx.font = chipFont;
  stackItems.forEach(item=>{
    const txt = item.toUpperCase();
    const tw = ctx.measureText(txt).width;
    const chipW = tw+34;
    if(px+chipW > w*0.91){ px = w*0.09; py += 52; }
    pill(ctx, txt, px, py, chipFont, 17, 8, theme.cream, 'rgba(231,183,94,.10)', 'rgba(231,183,94,.5)');
    px += chipW+10;
  });
  py += 66;

  function dataRow(y, l1,v1,l2,v2){
    ctx.textAlign='left';
    ctx.font = `13px ${FONT_MONO}, monospace`;
    ctx.fillStyle= theme.light? 'rgba(0,0,0,.5)':'rgba(244,236,216,.5)';
    ctx.save(); ctx.letterSpacing='2px'; ctx.fillText(l1, w*0.09, y); ctx.fillText(l2, w*0.55, y); ctx.restore();
    ctx.font = `700 21px ${FONT_MONO}, monospace`;
    ctx.fillStyle = theme.cream; ctx.fillText(v1, w*0.09, y+30);
    ctx.fillStyle = theme.coral; ctx.fillText(v2, w*0.55, y+30);
  }
  dataRow(py, 'ID NUMBER', fields.idNum || genIdNum(fields.name), 'STATUS', fields.mood || '🟢 SHIPPING');
  dataRow(py+70, 'VALID DATES', '28–31 OCT 2026', 'LOCATION', 'GOA, INDIA');

  sunIcon(ctx, w*0.09, h*0.062, w*0.075, theme);
  devanagariSticker(ctx, w*0.905, h*0.895, w*0.045, .12, theme);
  ribbon(ctx, w, h, h*0.895, h*0.105, '#FrameInGoa', '', theme);
}

/* ================= RENDER: SQUAD ================= */
function renderSquad(ctx, w, h, theme, members, teamName){
  bgWash(ctx,w,h,theme);
  ctx.textAlign='center';
  ctx.font = `15px ${FONT_MONO}, monospace`;
  ctx.fillStyle = theme.signal;
  ctx.save(); ctx.letterSpacing='4px'; ctx.fillText('SQUAD SIGNAL', w/2, h*0.085); ctx.restore();

  const team = (teamName || 'MY CREW').toUpperCase();
  const teamSize = fitFontSize(ctx, team, w*0.84, 54, 26, '', `${FONT_DISPLAY}, sans-serif`);
  ctx.font = `${teamSize}px ${FONT_DISPLAY}, sans-serif`;
  ctx.fillStyle = theme.cream;
  ctx.fillText(team, w/2, h*0.15);

  const list = members.slice(0,4);
  const n = list.length;
  let positions = [];
  const midY = h*0.5;
  if(n<=2){
    const gap = w*0.34;
    positions = n===1 ? [[w/2, midY]] : [[w/2-gap/2, midY],[w/2+gap/2, midY]];
  } else {
    positions = [
      [w*0.305, midY-h*0.115],[w*0.695, midY-h*0.115],
      [w*0.305, midY+h*0.135],[w*0.695, midY+h*0.135]
    ].slice(0,n);
  }
  const r = n<=2 ? w*0.155 : w*0.135;
  const emblemX = w/2, emblemY = midY + (n>2?h*0.01:0);

  ctx.save();
  ctx.strokeStyle='rgba(231,183,94,.35)'; ctx.lineWidth=1.6; ctx.setLineDash([2,8]);
  positions.forEach(p=>{ ctx.beginPath(); ctx.moveTo(emblemX,emblemY); ctx.lineTo(p[0],p[1]); ctx.stroke(); });
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.arc(emblemX,emblemY,w*0.075,0,Math.PI*2);
  const eg = ctx.createLinearGradient(emblemX-40,emblemY-40,emblemX+40,emblemY+40);
  eg.addColorStop(0,theme.gold); eg.addColorStop(1,theme.goldDk);
  ctx.fillStyle=eg; ctx.fill();
  ctx.fillStyle=theme.ink;
  ctx.font = `34px ${FONT_DISPLAY}, sans-serif`;
  ctx.textBaseline='middle';
  ctx.fillText('HH', emblemX, emblemY+2);
  ctx.restore();

  list.forEach((m,i)=>{
    const [cx,cy] = positions[i];
    dashedRing(ctx,cx,cy,r+16,theme.signal,[2,10],1.8, i*0.6);
    drawPhotoInCircle(ctx, m.img?{img:m.img,scale:1,panX:0,panY:0}:null, cx,cy,r,theme);
    goldRing(ctx,cx,cy,r,9,theme);
    ctx.textAlign='center';
    const mName = (m.name||`Builder ${i+1}`).toUpperCase();
    const mSize = fitFontSize(ctx, mName, r*2.1, 24, 13, '700', `${FONT_MONO}, monospace`);
    ctx.font = `700 ${mSize}px ${FONT_MONO}, monospace`;
    ctx.fillStyle = theme.cream;
    ctx.fillText(mName, cx, cy+r+42);
  });

  sunIcon(ctx, w*0.1, h*0.075, w*0.07, theme);
  devanagariSticker(ctx, w*0.9, h*0.075, w*0.045, -.1, theme);
  ribbon(ctx, w, h, h*0.88, h*0.12, '#FrameInGoa', '28 – 31 OCT 2026  ·  GOA, INDIA', theme);
}
