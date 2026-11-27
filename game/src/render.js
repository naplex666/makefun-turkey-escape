// Everything the player sees: stage backgrounds, the turkey, the farmer, the cook,
// hazards, pickups, particles, the HUD, banners and the title/pause/end screens.
// All art is drawn in code — no image files. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the canvas.
import { FIELD, FONT, PALETTE, STAGES, TURKEY, PX_PER_M, OVEN, COOK } from './config.js';
import { KIND_BELL, KIND_COOK, KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-5, -2, -9, 2, 0, 9);
  ctx.bezierCurveTo(9, 2, 5, -2, 0, 3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, x, y, runPhase, opts = {}) {
  const { hidden = false, dashing = false, blink = false } = opts;
  if (blink) return;
  ctx.save();
  // Draw bigger than the hitbox (visualScale) and lift the centre so the feet
  // stay on the ground line instead of sinking into it.
  const s = TURKEY.visualScale ?? 1;
  ctx.translate(x + TURKEY.width / 2, y + TURKEY.height / 2 - (s - 1) * 30);
  ctx.scale(s, s);
  if (hidden) ctx.scale(1, 0.55);
  // tail fan, wagging with the run
  const wag = Math.sin(runPhase) * 0.12;
  ctx.fillStyle = PALETTE.feather[0];
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(-0.5 + i * 0.28 + wag);
    ctx.beginPath();
    ctx.ellipse(-30, -14, 16, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.feather[i + 2];
    ctx.fill();
    ctx.restore();
  }
  // dash trail
  if (dashing) {
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-34 - i * 10, -6 + i * 8);
      ctx.lineTo(-58 - i * 10, -6 + i * 8);
      ctx.stroke();
    }
  }
  // body
  ctx.fillStyle = PALETTE.turkey;
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, 10, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // wing
  ctx.fillStyle = '#8a5a22';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 15, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // legs, running
  const legSwing = Math.sin(runPhase) * 10;
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 22); ctx.lineTo(-8 + legSwing, 30);
  ctx.moveTo(8, 22); ctx.lineTo(8 - legSwing, 30);
  ctx.stroke();
  // head
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(24, -16, 13, 0, Math.PI * 2);
  ctx.fill();
  // beak + wattle
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(34, -18); ctx.lineTo(46, -14); ctx.lineTo(34, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(28, -6, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // eye
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(27, -19, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // red bandana
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.moveTo(12, -24); ctx.quadraticCurveTo(24, -30, 34, -24);
  ctx.lineTo(30, -18); ctx.quadraticCurveTo(22, -22, 14, -18);
  ctx.closePath();
  ctx.fill();
  // pilgrim hat — the Thanksgiving gag: the bird dresses as a pilgrim
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.ellipse(24, -27, 19, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11, -27);
  ctx.lineTo(13, -46);
  ctx.quadraticCurveTo(24, -50, 35, -46);
  ctx.lineTo(37, -27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(20, -38, 8, 6);
  ctx.restore();
}

function drawFarmer(ctx, x, y, runPhase, mode, alarmed) {
  ctx.save();
  ctx.translate(x, y);
  // A distracted farmer turns his back on the turkey — the bell worked.
  const flipped = mode === 'distracted';
  if (flipped) ctx.save();
  if (flipped) ctx.scale(-1, 1);
  const swing = Math.sin(runPhase) * 12;
  // legs
  ctx.strokeStyle = PALETTE.farmerPants;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -52); ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // body: shirt + overalls
  ctx.fillStyle = PALETTE.farmerShirt;
  rr(ctx, -20, -96, 40, 48, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerPants;
  rr(ctx, -18, -72, 36, 24, 6);
  ctx.fill();
  // arm + pitchfork
  ctx.strokeStyle = '#c98a4b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -88); ctx.lineTo(30 - swing * 0.4, -58);
  ctx.stroke();
  ctx.strokeStyle = '#8a93a3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30 - swing * 0.4, -118); ctx.lineTo(30 - swing * 0.4, -52);
  ctx.moveTo(24 - swing * 0.4, -118); ctx.lineTo(30 - swing * 0.4, -106);
  ctx.moveTo(36 - swing * 0.4, -118); ctx.lineTo(30 - swing * 0.4, -106);
  ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -108, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -118, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -120, 12, Math.PI, 0);
  ctx.fill();
  // angry brows + mustache
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-9, -112); ctx.lineTo(-2, -109);
  ctx.moveTo(9, -112); ctx.lineTo(2, -109);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(0, -100, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (flipped) ctx.restore();
  // state bubble (unflipped, so the text stays readable)
  if (mode === 'search') {
    ctx.fillStyle = '#fff8ec';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('?', 26, -128);
  } else if (mode === 'distracted') {
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('~ ~', 22, -128);
    // the bell that did it, ringing above his head
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(58, -140, 9, Math.PI, 0);
    ctx.lineTo(67, -132);
    ctx.lineTo(49, -132);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.beginPath();
    ctx.arc(58, -129, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (alarmed) {
    ctx.fillStyle = '#ff5a4b';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('!', 26, -130);
  }
  ctx.restore();
}

function drawCook(ctx, x, y, phase, time) {
  ctx.save();
  ctx.translate(x, y);
  // legs + apron
  ctx.fillStyle = '#5a6b7a';
  rr(ctx, -16, -58, 32, 58, 6);
  ctx.fill();
  ctx.fillStyle = '#f5f0e6';
  rr(ctx, -14, -96, 28, 42, 6);
  ctx.fill();
  // arm + knife (wind-up back, swipe forward)
  const armAngle = phase === 1 ? -0.9 : phase === 2 ? 0.9 : -0.2;
  ctx.save();
  ctx.translate(10, -88);
  ctx.rotate(armAngle);
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(26, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.moveTo(26, -4); ctx.lineTo(52, -2); ctx.lineTo(26, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (phase === 2) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(10, -60, 56, -0.6, 0.9);
    ctx.stroke();
  }
  // head + tall cook hat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cookHat;
  rr(ctx, -13, -142, 26, 26, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -142, 13, Math.PI, 0);
  ctx.fill();
  // moustache
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.ellipse(0, -100, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  void time;
  ctx.restore();
}

function drawBackground(ctx, stage, scrollX, time) {
  const sky = STAGES[stage].sky;
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.62, sky[1]);
  grad.addColorStop(0.62, '#3a2a1e');
  grad.addColorStop(1, '#2b1a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // sun + clouds
  ctx.fillStyle = 'rgba(255, 236, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(1080, 96, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 248, 236, 0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % 1500) - 120;
    const cy = 70 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 0) {
    // distant barn + windmill, slow parallax
    const bx = 900 - (scrollX * 0.15) % 1600;
    ctx.fillStyle = '#6b3a24';
    ctx.fillRect(bx, 300, 190, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 12, 300); ctx.lineTo(bx + 95, 232); ctx.lineTo(bx + 202, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(bx + 260, 260, 14, 190);
    ctx.save();
    ctx.translate(bx + 267, 250);
    ctx.rotate(time * 0.4);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#d9c3a5';
      ctx.fillRect(-4, -70, 8, 70);
    }
    ctx.restore();
    // pumpkins on the ground line
    ctx.fillStyle = '#e07a2f';
    for (let i = 0; i < 5; i += 1) {
      const px = 120 + i * 260 - ((scrollX * 0.5) % 260);
      ctx.beginPath();
      ctx.ellipse(px, FIELD.groundY - 12, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // barn interior: beams + hanging lantern
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, 0, FIELD.width, 26);
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(i * 300 - ((scrollX * 0.3) % 300), 26, 22, 150);
    }
    ctx.fillStyle = '#f2c14e';
    const lx = 640 + Math.sin(time * 0.8) * 6;
    ctx.beginPath();
    ctx.arc(lx, 120, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242, 193, 78, 0.18)';
    ctx.beginPath();
    ctx.arc(lx, 120, 60, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // kitchen: tiles, window, hanging pots
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(0, 0, FIELD.width, 300);
    ctx.strokeStyle = '#cbb89a';
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
    for (let y = 0; y < 300; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke(); }
    ctx.fillStyle = '#7fb3d9';
    rr(ctx, 180, 60, 220, 160, 10);
    ctx.fill();
    ctx.fillStyle = '#f7b267';
    ctx.beginPath();
    ctx.arc(330, 120, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a4a3a';
    for (let i = 0; i < 4; i += 1) {
      const px = 700 + i * 130;
      ctx.beginPath();
      ctx.arc(px, 90, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 2, 60, 4, 8);
    }
  }
  // ground
  ctx.fillStyle = STAGES[stage].ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  if (stage === 2) {
    ctx.fillStyle = '#d9c3a5';
    for (let x = -((scrollX) % 96); x < FIELD.width; x += 96) {
      ctx.fillRect(x, FIELD.groundY + 34, 90, 4);
    }
  } else {
    // fence posts scrolling past
    ctx.fillStyle = '#5d4030';
    for (let x = -((scrollX) % 180); x < FIELD.width; x += 180) {
      ctx.fillRect(x, FIELD.groundY - 44, 10, 44);
    }
    ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 6);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);

  function draw(state, screen, best) {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const t = state.turkey;
    const scrollX = t.wx - t.sx;
    const time = state.time;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
    ctx.translate(shakeX, shakeY);

    drawBackground(ctx, state.stage, scrollX, time);

    // --- entities, back to front ---
    for (const it of state.items) {
      if (!it.active) continue;
      const ex = it.wx - scrollX;
      if (ex < -300 || ex > FIELD.width + 300) continue;
      if (it.kind === KIND_HAY) {
        ctx.fillStyle = '#d9a441';
        ctx.beginPath();
        ctx.ellipse(ex + 55, FIELD.groundY - 34, 56, 38, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#b5852f';
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(ex + 55 + i * 18, FIELD.groundY - 66);
          ctx.lineTo(ex + 55 + i * 14, FIELD.groundY - 30);
          ctx.stroke();
        }
      } else if (it.kind === KIND_FENCE) {
        ctx.fillStyle = '#7a5230';
        ctx.fillRect(ex, it.y, 8, it.h);
        ctx.fillRect(ex + it.w - 8, it.y, 8, it.h);
        ctx.fillRect(ex, it.y + 8, it.w, 8);
        ctx.fillRect(ex, it.y + 28, it.w, 8);
      } else if (it.kind === KIND_OVEN) {
        const flameUp = it.phase > OVEN.cycle - OVEN.upTime;
        ctx.fillStyle = '#3a3f4a';
        rr(ctx, ex, it.y, it.w, it.h, 8);
        ctx.fill();
        ctx.fillStyle = '#22252c';
        rr(ctx, ex + 12, it.y + 16, it.w - 24, 34, 5);
        ctx.fill();
        ctx.fillStyle = flameUp ? '#ff9d2e' : '#5a3a22';
        ctx.beginPath();
        ctx.arc(ex + 26, it.y + 33, 6, 0, Math.PI * 2);
        ctx.arc(ex + it.w - 26, it.y + 33, 6, 0, Math.PI * 2);
        ctx.fill();
        if (flameUp) {
          const flick = Math.sin(time * 22 + it.wx) * 8;
          ctx.fillStyle = '#ff6b1a';
          ctx.beginPath();
          ctx.moveTo(ex + 14, it.y);
          ctx.quadraticCurveTo(ex + it.w / 2 + flick, it.y - OVEN.flame, ex + it.w - 14, it.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd94a';
          ctx.beginPath();
          ctx.moveTo(ex + 28, it.y);
          ctx.quadraticCurveTo(ex + it.w / 2 - flick, it.y - OVEN.flame * 0.55, ex + it.w - 28, it.y);
          ctx.closePath();
          ctx.fill();
        }
      } else if (it.kind === KIND_KNIFE) {
        // landing shadow, growing as it falls
        const land = Math.min(1, Math.max(0, it.y / FIELD.groundY));
        ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + land * 0.25})`;
        ctx.beginPath();
        ctx.ellipse(ex + it.w / 2, FIELD.groundY + 4, 14 + land * 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(ex + it.w / 2, it.y + it.h / 2);
        ctx.rotate(0.12);
        ctx.fillStyle = '#c9ced6';
        ctx.beginPath();
        ctx.moveTo(-6, -it.h / 2 + 14); ctx.lineTo(6, -it.h / 2 + 14); ctx.lineTo(0, it.h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7a4a26';
        ctx.fillRect(-8, -it.h / 2, 16, 16);
        ctx.restore();
      } else if (it.kind === KIND_COOK) {
        drawCook(ctx, ex + it.w / 2, FIELD.groundY, it.phase, time);
      }
    }

    // pickups
    for (const pk of state.pickups) {
      if (!pk.active) continue;
      const ex = pk.wx - scrollX;
      if (ex < -80 || ex > FIELD.width + 80) continue;
      const py = pk.y + Math.sin(pk.bob) * 5;
      if (pk.kind === KIND_CORN || pk.kind === KIND_GOLDEN) {
        const golden = pk.kind === KIND_GOLDEN;
        ctx.save();
        ctx.translate(ex + 15, py + 15);
        ctx.rotate(Math.sin(pk.bob) * 0.1);
        ctx.fillStyle = golden ? '#ffd94a' : PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let i = -1; i <= 1; i += 1) { ctx.fillRect(i * 6 - 1, -12, 2, 24); }
        ctx.fillStyle = PALETTE.leaf;
        ctx.beginPath();
        ctx.ellipse(-9, 12, 6, 10, 0.6, 0, Math.PI * 2);
        ctx.ellipse(9, 12, 6, 10, -0.6, 0, Math.PI * 2);
        ctx.fill();
        if (golden) {
          ctx.fillStyle = '#fff8ec';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('★', -7, -16);
        }
        ctx.restore();
      } else if (pk.kind === KIND_BELL) {
        ctx.save();
        ctx.translate(ex + 15, py + 15);
        ctx.fillStyle = PALETTE.bell;
        ctx.beginPath();
        ctx.arc(0, 0, 15, Math.PI, 0);
        ctx.lineTo(15, 8); ctx.lineTo(-15, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b8860b';
        ctx.beginPath();
        ctx.arc(0, 12, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // farmer (behind the turkey, to its left)
    const farmer = state.farmer;
    const farmerX = t.sx - farmer.gap * PX_PER_M;
    if (farmerX > -160) {
      drawFarmer(ctx, farmerX + 40, FIELD.groundY, farmer.runPhase, farmer.mode, farmer.alarmed);
      // close-danger warning while he is chasing: the gap in metres, right above him
      if (farmer.mode === 'chase' && farmer.gap <= 10) {
        const label = `FARMER ${Math.round(farmer.gap)}m!`;
        ctx.font = `bold 22px ${FONT}`;
        const w = ctx.measureText(label).width + 26;
        ctx.fillStyle = 'rgba(60, 16, 12, 0.88)';
        rr(ctx, farmerX + 40 - w / 2, FIELD.groundY - 188, w, 34, 9);
        ctx.fill();
        ctx.fillStyle = '#ff6b5e';
        ctx.textAlign = 'center';
        ctx.fillText(label, farmerX + 40, FIELD.groundY - 164);
        ctx.textAlign = 'left';
      }
    } else {
      // off-screen warning: how far behind is he?
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText(`◀ FARMER ${Math.round(farmer.gap)}m`, 24, FIELD.groundY - 130);
    }

    // turkey
    const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (t.hidden) {
      // crouched behind a hay pile
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(t.sx + 32, FIELD.groundY - 26, 52, 34, 0, Math.PI, 0);
      ctx.fill();
      drawTurkey(ctx, t.sx, t.y + 18, 0, { hidden: true });
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      const airH = Math.max(0, (FIELD.groundY - TURKEY.height - t.y) / 140);
      ctx.beginPath();
      ctx.ellipse(t.sx + 32, FIELD.groundY + 6, 30 * (TURKEY.visualScale ?? 1) * (1 - airH * 0.4), 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawTurkey(ctx, t.sx, t.y, t.runPhase, { dashing: t.dashing, blink });
    }

    // ---- HUD ----
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 14, 12, 300, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 28, 40);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, 28, 64);

    // stage + progress, top centre
    const stage = STAGES[state.stage];
    const stageDist = Math.max(0, state.distance - state.stageStart);
    const prog = Math.min(1, stageDist / stage.length);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 440, 12, 400, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(stage.name, 640, 38);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.25)';
    rr(ctx, 460, 50, 360, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    rr(ctx, 460, 50, 360 * prog, 10, 5);
    ctx.fill();

    // lives + distance + bells, top right
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 966, 12, 300, 64, 12);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      heart(ctx, 1000 + i * 30, 34, 1.1, i < state.lives ? PALETTE.heart : 'rgba(255,255,255,0.2)');
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.floor(state.distance)} m`, 1252, 40);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BELL ×${state.bells}   CORN ${state.corn}`, 1252, 64);
    ctx.textAlign = 'left';

    // dash cooldown, bottom left
    const dashReady = t.dashCd <= 0;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 14, 668, 170, 38, 10);
    ctx.fill();
    ctx.fillStyle = dashReady ? PALETTE.accent : 'rgba(255,248,236,0.3)';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('DASH', 26, 693);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.25)';
    rr(ctx, 78, 678, 80, 10, 5);
    ctx.fill();
    ctx.fillStyle = dashReady ? PALETTE.accent : '#8a93a3';
    rr(ctx, 78, 678, 80 * (dashReady ? 1 : 1 - t.dashCd / 2.5), 10, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 248, 236, 0.6)';
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('Arrows/WASD move · Space jump · Shift dash · ↓ hide in hay · P pause · M mute', 1266, 693);
    ctx.textAlign = 'left';

    // stage banner
    if (state.banner) {
      const a = Math.min(1, state.banner.t);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
      ctx.fillRect(0, 250, FIELD.width, 130);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 64px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.banner.title, 640, 312);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `26px ${FONT}`;
      ctx.fillText(state.banner.sub, 640, 352);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }

    // ---- screens ----
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(43, 26, 18, 0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 96px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('TURKEY RUN', 640, 190);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 34px ${FONT}`;
      ctx.fillText('Thanksgiving Escape', 640, 240);
      ctx.font = `22px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('The farmer wants you for dinner. Run from the farmyard to the kitchen door —', 640, 300);
      ctx.fillText('dodge fences, falling carving knives and ovens, hide in the hay, ring the bell.', 640, 330);
      ctx.fillStyle = PALETTE.panel;
      rr(ctx, 390, 370, 500, 108, 14);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `20px ${FONT}`;
      ctx.fillText('← → / A D  move      SPACE jump', 640, 402);
      ctx.fillText('SHIFT dash      ↓ hide in hay', 640, 432);
      ctx.fillText('Catch corn for points — don\'t let the farmer catch YOU', 640, 462);
      const pulse = 0.65 + Math.sin(time * 4) * 0.35;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText('PRESS SPACE OR CLICK TO START', 640, 540);
      ctx.globalAlpha = 1;
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `20px ${FONT}`;
        ctx.fillText(`Best score: ${best}`, 640, 580);
      }
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(43, 26, 18, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 72px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', 640, 340);
      ctx.font = `24px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Press P or Space to keep running', 640, 390);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_OVER) {
      const escaped = state.over === 'escaped';
      ctx.fillStyle = escaped ? 'rgba(30, 60, 20, 0.55)' : 'rgba(60, 16, 12, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = escaped ? '#a8e063' : '#ff6b5e';
      ctx.font = `bold 88px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 260);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `28px ${FONT}`;
      ctx.fillText(
        escaped
          ? 'You outran Thanksgiving dinner — the kitchen door is behind you!'
          : `The farmer got you at ${Math.floor(state.distance)} m. Dinner is served...`,
        640, 320,
      );
      ctx.font = `bold 34px ${FONT}`;
      ctx.fillText(`SCORE ${Math.floor(state.score)}    BEST ${best}`, 640, 390);
      ctx.font = `22px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`Corn ${state.corn}   ·   Distance ${Math.floor(state.distance)} m   ·   Time ${Math.floor(state.elapsed)} s`, 640, 430);
      const pulse = 0.65 + Math.sin(time * 4) * 0.35;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 28px ${FONT}`;
      ctx.fillText('PRESS SPACE TO RUN AGAIN', 640, 500);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  return { draw };
}
