// The farmer's brain: chase, search, distract. He is a pressure meter the player manages
// with dashes, corn and bells — not a sprite that teleports. `gap` is metres behind the
// turkey; when it reaches zero he catches the bird.
import { DASH, FARMER } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_DISTRACTED = 'distracted';

export function createFarmer() {
  const farmer = { gap: FARMER.startGap, mode: FARMER_CHASE, timer: 0, runPhase: 0, alarmed: false };

  function reset() {
    farmer.gap = FARMER.startGap;
    farmer.mode = FARMER_CHASE;
    farmer.timer = 0;
    farmer.runPhase = 0;
    farmer.alarmed = false;
  }

  // Called every step. `flags` tells what the turkey just did; returns true when caught.
  function update(dt, stage, flags) {
    farmer.runPhase += dt * 11;
    farmer.alarmed = farmer.gap < 8;
    if (farmer.mode === FARMER_DISTRACTED) {
      farmer.timer -= dt;
      if (farmer.timer <= 0) {
        farmer.mode = FARMER_CHASE;
        farmer.gap += FARMER.distractGain;
      }
      return false;
    }
    if (farmer.mode === FARMER_SEARCH) {
      farmer.timer -= dt;
      if (farmer.timer <= 0) {
        farmer.mode = FARMER_CHASE;
        farmer.gap += FARMER.searchGain;
      }
      return false;
    }
    // Chase: the gap closes steadily, faster in later stages. Dashing and corn buy room.
    farmer.gap -= FARMER.chaseRate[stage] * dt;
    if (flags.dash) farmer.gap += DASH.gapGain;
    if (flags.corn) farmer.gap += FARMER.cornGain;
    if (flags.hit) farmer.gap -= FARMER.hitLoss;
    if (farmer.gap <= 0) {
      farmer.gap = 0;
      return true;
    }
    return false;
  }

  function startSearch() {
    if (farmer.mode !== FARMER_CHASE) return false;
    farmer.mode = FARMER_SEARCH;
    farmer.timer = FARMER.searchTime;
    return true;
  }

  function distract() {
    if (farmer.mode === FARMER_DISTRACTED) return false;
    farmer.mode = FARMER_DISTRACTED;
    farmer.timer = FARMER.distractTime;
    return true;
  }

  return { farmer, reset, update, startSearch, distract };
}
