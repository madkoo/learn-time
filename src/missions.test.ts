import { describe, expect, it } from 'vitest';
import {
  advanceMission, curatedTargets, isValidMissionTarget, loadUnlockedStage, missionRoutines,
  replaceMissionTarget, replayMission, saveUnlockedStage, startMission, UNLOCKED_STAGE_KEY,
  unlockAfterMission,
} from './missions';

function complete(stage: number) {
  let mission = startMission(stage);
  for (let index = 0; index < missionRoutines.length; index++) {
    mission = advanceMission(mission, 'correct');
  }
  return mission;
}

describe('mission schedules', () => {
  it('curates five valid times in the right routine windows for every stage', () => {
    expect(curatedTargets).toHaveLength(4);
    for (let stage = 0; stage < curatedTargets.length; stage++) {
      const mission = startMission(stage);
      expect(mission.targets).toHaveLength(5);
      mission.targets.forEach((time, index) => {
        expect(isValidMissionTarget(stage, index, time)).toBe(true);
      });
    }
    expect(curatedTargets[0]![1]! % 60).toBe(30);
    expect([15, 45]).toContain(curatedTargets[1]![0]! % 60);
    expect(curatedTargets[2]![0]! % 15).not.toBe(0);
    expect(curatedTargets[3]![0]! % 5).not.toBe(0);
  });

  it('generates replay times within each window, without repeating a stop or losing precision', () => {
    for (let stage = 0; stage < curatedTargets.length; stage++) {
      const first = complete(stage);
      const replay = replayMission(first, () => 0.37);
      expect(replay.index).toBe(0);
      expect(replay.complete).toBe(false);
      expect(new Set(replay.targets).size).toBe(missionRoutines.length);
      replay.targets.forEach((time, index) => {
        expect(time).not.toBe(first.targets[index]);
        expect(isValidMissionTarget(stage, index, time)).toBe(true);
      });
      const slot = stage === 0 ? 1 : 0;
      const minute = replay.targets[slot]! % 60;
      expect(stage === 0 ? minute === 30
        : stage === 1 ? [15, 45].includes(minute)
          : stage === 2 ? minute % 15 !== 0 : minute % 5 !== 0).toBe(true);
    }
  });

  it('replaces a revealed target in the same routine and precision category', () => {
    const mission = startMission(3);
    const replacement = replaceMissionTarget(mission, () => 0);
    expect(replacement.index).toBe(mission.index);
    expect(replacement.targets[0]).not.toBe(mission.targets[0]);
    expect(mission.targets.slice(1)).not.toContain(replacement.targets[0]);
    expect(isValidMissionTarget(3, 0, replacement.targets[0]!)).toBe(true);
    expect(replacement.targets[0]! % 5).not.toBe(0);
    expect(mission.targets).toEqual(curatedTargets[3]);
  });

  it('handles the 12-to-1 routine window without leaving the 12-hour clock', () => {
    expect(isValidMissionTarget(2, 2, 35)).toBe(true);
    const replay = replayMission(complete(2), () => 0.5);
    expect(replay.targets[2]).toBeGreaterThanOrEqual(0);
    expect(replay.targets[2]).toBeLessThan(720);
    expect(isValidMissionTarget(2, 2, replay.targets[2]!)).toBe(true);
  });
});

describe('mission transitions and stage unlocks', () => {
  it('advances one stop only for a correct answer and finishes after five', () => {
    let mission = startMission(0);
    for (const outcome of ['unanswered', 'incorrect', 'revealed'] as const) {
      expect(() => advanceMission(mission, outcome)).toThrow(/only after a correct answer/);
      expect(mission.index).toBe(0);
    }
    for (let index = 0; index < 4; index++) {
      mission = advanceMission(mission, 'correct');
      expect(mission.index).toBe(index + 1);
      expect(mission.complete).toBe(false);
    }
    mission = advanceMission(mission, 'correct');
    expect(mission.index).toBe(5);
    expect(mission.complete).toBe(true);
    expect(() => advanceMission(mission, 'correct')).toThrow(/completed mission/);
  });

  it('unlocks only the next stage when the current highest unlocked stage is completed', () => {
    expect(unlockAfterMission(0, complete(0))).toBe(1);
    expect(unlockAfterMission(0, complete(2))).toBe(0);
    expect(unlockAfterMission(2, complete(1))).toBe(2);
    expect(unlockAfterMission(3, complete(3))).toBe(3);
    expect(() => unlockAfterMission(0, startMission(0))).toThrow(/must be complete/);
  });
});

describe('session unlock storage', () => {
  it('accepts only a single supported integer and stores only that value', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(loadUnlockedStage(storage)).toBe(0);
    saveUnlockedStage(storage, 2);
    expect(values).toEqual(new Map([[UNLOCKED_STAGE_KEY, '2']]));
    expect(loadUnlockedStage(storage)).toBe(2);
  });

  it.each(['', '01', '-1', '4', '1.0', 'NaN', ' 2'])('ignores malformed stage %s', value => {
    expect(loadUnlockedStage({ getItem: () => value })).toBe(0);
  });

  it('surfaces storage failures to the caller', () => {
    const unavailable = {
      getItem: () => { throw new DOMException('blocked', 'SecurityError'); },
      setItem: () => { throw new DOMException('blocked', 'SecurityError'); },
    };
    expect(() => loadUnlockedStage(unavailable)).toThrow();
    expect(() => saveUnlockedStage(unavailable, 1)).toThrow();
  });
});
