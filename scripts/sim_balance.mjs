/**
 * Headless Economy & Wave Pacing Simulator for Furtified!
 * Mirrors exact formulas from src/game/data.ts & src/game/engine.ts to verify
 * Run 1 (new player), Run 3, Run 6, and Run 12 progression curves.
 */

const WAVE_DURATION_BASE = 20;

const DOGS = [
  { kind: 'grunt', minWave: 1, weight: 40, baseHp: 11, baseDmg: 2, bones: 3, tagCh: 0.34, tagAmt: 1, tunaCh: 0.14, tunaAmt: 1, swarm: 1 },
  { kind: 'chihuahua', minWave: 2, weight: 18, baseHp: 4, baseDmg: 1, bones: 1, tagCh: 0.16, tagAmt: 1, tunaCh: 0.06, tunaAmt: 1, swarm: 5 },
  { kind: 'dasher', minWave: 2, weight: 22, baseHp: 8, baseDmg: 2, bones: 3, tagCh: 0.36, tagAmt: 1, tunaCh: 0.14, tunaAmt: 1, swarm: 1 },
  { kind: 'poodle', minWave: 3, weight: 16, baseHp: 11, baseDmg: 3, bones: 4, tagCh: 0.42, tagAmt: 1, tunaCh: 0.18, tunaAmt: 1, swarm: 1 },
  { kind: 'raider', minWave: 4, weight: 16, baseHp: 17, baseDmg: 3, bones: 5, tagCh: 0.48, tagAmt: 2, tunaCh: 0.2, tunaAmt: 1, swarm: 1 },
  { kind: 'medic', minWave: 4, weight: 12, baseHp: 22, baseDmg: 2, bones: 6, tagCh: 0.52, tagAmt: 2, tunaCh: 0.24, tunaAmt: 1, swarm: 1 },
  { kind: 'drummer', minWave: 5, weight: 11, baseHp: 18, baseDmg: 2, bones: 6, tagCh: 0.5, tagAmt: 2, tunaCh: 0.22, tunaAmt: 1, swarm: 1 },
  { kind: 'shield', minWave: 6, weight: 14, baseHp: 32, baseDmg: 4, bones: 7, tagCh: 0.58, tagAmt: 2, tunaCh: 0.26, tunaAmt: 1, swarm: 1 },
  { kind: 'sapper', minWave: 7, weight: 11, baseHp: 15, baseDmg: 9, bones: 6, tagCh: 0.55, tagAmt: 2, tunaCh: 0.24, tunaAmt: 1, swarm: 1 },
  { kind: 'burrower', minWave: 8, weight: 11, baseHp: 20, baseDmg: 4, bones: 7, tagCh: 0.56, tagAmt: 2, tunaCh: 0.25, tunaAmt: 1, swarm: 1 },
];

const BOSSES = [
  { name: 'Chieftain Barkus', baseHp: 205, baseDmg: 12, bones: 40, tags: 15, tuna: 10 },
  { name: 'Baron Von Poodle', baseHp: 230, baseDmg: 10, bones: 52, tags: 20, tuna: 14 },
  { name: 'Dreadhound Rex', baseHp: 310, baseDmg: 16, bones: 70, tags: 28, tuna: 18 },
];

function tempCost(lvl, perm) {
  const eff = lvl + Math.floor(perm * 0.45);
  return Math.round(8 + eff * 4.5 + Math.pow(lvl, 1.32) * 1.4);
}

function permCost(lvl) {
  return Math.round(10 + lvl * 7 + Math.pow(lvl, 1.36) * 2.1);
}

function simulateRun({ label, permDmg, permHp, permSpd, squadCount, catPermLvl, starMult, relicMult }) {
  let tempDmg = 0;
  let tempHp = 0;
  let tempSpd = 0;
  let bones = 0;
  let tags = 0;
  let tuna = 0;
  let kills = 0;
  let hp = Math.round(34 + permHp * 10);
  let maxHp = hp;
  let reachedWave = 1;

  for (let w = 1; w <= 20; w++) {
    reachedWave = w;
    // Buy temp upgrades greedily with fish bones
    let bought = true;
    while (bought) {
      bought = false;
      const cD = tempCost(tempDmg, permDmg);
      const cS = tempCost(tempSpd, permSpd);
      const cH = tempCost(tempHp, permHp);
      if (bones >= cD && tempDmg <= tempSpd + 1) {
        bones -= cD;
        tempDmg++;
        bought = true;
      } else if (bones >= cS) {
        bones -= cS;
        tempSpd++;
        bought = true;
      } else if (bones >= cH && hp < maxHp * 0.8) {
        bones -= cH;
        tempHp++;
        maxHp = Math.round(34 + (permHp + tempHp) * 10);
        hp = Math.min(maxHp, hp + 10);
        bought = true;
      }
    }

    const heroDmg = Math.round(5 + (permDmg + tempDmg) * 3.2);
    const heroDelay = Math.max(0.14, 0.7 / Math.pow(1.09, permSpd + tempSpd));
    const heroDps = heroDmg / heroDelay;
    const catDpsPerUnit = (4.5 * (1 + (catPermLvl - 1) * 0.25) * starMult) / 0.82;
    const relBonus = w >= 4 ? relicMult : 1;
    const totalDps = (heroDps + squadCount * catDpsPerUnit) * relBonus * 1.18; // +18% for active skills/rally

    const waveDur = Math.min(30, WAVE_DURATION_BASE + Math.floor(w * 0.6));
    const spawnInt = Math.max(0.36, 1.48 * Math.pow(0.935, w - 1));
    const batches = Math.floor(waveDur / spawnInt);
    const hpScale = 1 + (w - 1) * 0.22 + Math.pow(Math.max(0, w - 1), 1.3) * 0.042;

    const pool = DOGS.filter((d) => w >= d.minWave);
    const wSum = pool.reduce((s, d) => s + d.weight, 0);

    let waveEnemyHp = 0;
    let waveIncomingDmg = 0;
    let waveBones = 6 + w * 2;
    let waveTags = 0;
    let waveTuna = 0;
    let waveKills = 0;

    for (let b = 0; b < batches; b++) {
      const cnt = w >= 8 && b % 3 === 0 ? 2 : 1;
      for (let j = 0; j < cnt; j++) {
        // Expected average across pool
        for (const d of pool) {
          const p = d.weight / wSum;
          const n = d.swarm * p;
          waveEnemyHp += d.baseHp * hpScale * n;
          waveIncomingDmg += d.baseDmg * (1 + (w - 1) * 0.12) * n * 0.32;
          waveBones += d.bones * n;
          waveTags += d.tagCh * d.tagAmt * n;
          waveTuna += d.tunaCh * d.tunaAmt * n;
          waveKills += n;
        }
      }
    }

    if (w % 5 === 0) {
      const boss = BOSSES[(Math.floor(w / 5) - 1) % BOSSES.length];
      waveEnemyHp += boss.baseHp * hpScale;
      waveIncomingDmg += boss.baseDmg * (1 + (w - 1) * 0.14) * 3.2;
      waveBones += boss.bones;
      waveTags += boss.tags;
      waveTuna += boss.tuna;
      waveKills += 1;
    }

    const timeToClear = waveEnemyHp / Math.max(1, totalDps);
    const pressure = Math.max(0, (timeToClear - waveDur * 0.72) / (waveDur * 0.5));
    const keepDmgTaken = waveIncomingDmg * Math.min(2.6, 0.28 + pressure * 1.15);

    hp -= keepDmgTaken;
    if (hp <= 0) {
      // Partial wave loot on death
      bones += Math.round(waveBones * 0.45);
      tags += Math.round(waveTags * 0.45);
      tuna += Math.round(waveTuna * 0.45);
      kills += Math.round(waveKills * 0.45);
      break;
    }

    // Cleared wave! +10% Keep HP recovery
    hp = Math.min(maxHp, hp + Math.round(maxHp * 0.1));
    bones += Math.round(waveBones);
    tags += Math.round(waveTags);
    tuna += Math.round(waveTuna);
    kills += Math.round(waveKills);
  }

  let affordUpgrades = 0;
  let remTags = tags;
  let simLvl = permDmg;
  while (remTags >= permCost(simLvl)) {
    remTags -= permCost(simLvl);
    simLvl++;
    affordUpgrades++;
  }

  console.log(
    `${label.padEnd(28)} | Death/Max W${String(reachedWave).padEnd(2)} | Kills=${String(kills).padEnd(3)} | Tags=${String(tags).padEnd(3)} | Tuna=${String(tuna).padEnd(3)} | PermUpgAfford=${affordUpgrades}`
  );
}

console.log('=== FURTIFIED! ECONOMY & WAVE PACING SIMULATION (TIER 1) ===');
simulateRun({ label: 'Run 1 (Fresh 2-Cat Starter)', permDmg: 0, permHp: 0, permSpd: 0, squadCount: 2, catPermLvl: 1, starMult: 1.0, relicMult: 1.25 });
simulateRun({ label: 'Run 3 (Early Workshop)', permDmg: 2, permHp: 2, permSpd: 2, squadCount: 3, catPermLvl: 2, starMult: 1.0, relicMult: 1.45 });
simulateRun({ label: 'Run 6 (Mid Squad + Syn)', permDmg: 5, permHp: 4, permSpd: 4, squadCount: 4, catPermLvl: 3, starMult: 1.2, relicMult: 1.75 });
simulateRun({ label: 'Run 12 (T1 Boss 15 Push)', permDmg: 9, permHp: 7, permSpd: 7, squadCount: 5, catPermLvl: 5, starMult: 1.45, relicMult: 2.15 });
