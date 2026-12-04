import { useSyncExternalStore } from 'react';

export interface LiveCycleSnapshot {
  cycle: number;
  elapsedSec: number;
}

let currentSnapshot: LiveCycleSnapshot = {
  cycle: 1,
  elapsedSec: 0,
};

let lastNotifiedWholeSec = -1;
let lastNotifiedCycle = -1;
const listeners = new Set<() => void>();

export function setLiveCycleClock(cycle: number, elapsedSec: number, force = false): void {
  const wholeSec = Math.floor(Math.max(0, elapsedSec));
  if (!force && cycle === lastNotifiedCycle && wholeSec === lastNotifiedWholeSec) {
    currentSnapshot.cycle = cycle;
    currentSnapshot.elapsedSec = elapsedSec;
    return;
  }
  lastNotifiedCycle = cycle;
  lastNotifiedWholeSec = wholeSec;
  currentSnapshot = { cycle, elapsedSec };
  listeners.forEach((fn) => fn());
}

export function getLiveCycleClockSnapshot(): LiveCycleSnapshot {
  return currentSnapshot;
}

function subscribeCycleClock(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCycleClock(fallbackCycle: number, fallbackElapsedSec: number): LiveCycleSnapshot {
  const snap = useSyncExternalStore(
    subscribeCycleClock,
    getLiveCycleClockSnapshot,
    getLiveCycleClockSnapshot
  );
  if (snap.cycle !== fallbackCycle && lastNotifiedCycle !== fallbackCycle) {
    return { cycle: fallbackCycle, elapsedSec: fallbackElapsedSec };
  }
  return snap;
}
