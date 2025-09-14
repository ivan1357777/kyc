// utils/xp.js

/** XP needed to go from level N to N+1 */
export function xpForLevel(level) {
    return level * 100;
  }
  
  /** Total XP needed to *reach* level N (i.e. sum of xpForLevel(1) through xpForLevel(N-1)) */
  export function cumulativeXpToLevel(level) {
    // sum_{i=1 to level-1} i*100 = 100 * (level-1)*level/2
    return 100 * (level - 1) * level / 2;
  }
  