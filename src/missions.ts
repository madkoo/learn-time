import { normalize, stages } from './time';

export const missionRoutines = [
  { id: 'breakfast', anchor: 7 * 60, window: [6 * 60, 9 * 60] },
  { id: 'goingOut', anchor: 8 * 60, window: [8 * 60, 11 * 60] },
  { id: 'lunch', anchor: 12 * 60, window: [11 * 60, 13 * 60] },
  { id: 'play', anchor: 15 * 60, window: [14 * 60, 17 * 60] },
  { id: 'bedtime', anchor: 20 * 60, window: [19 * 60, 22 * 60] },
] as const;

export type MissionStopId = (typeof missionRoutines)[number]['id'];
export type MissionOutcome = 'unanswered' | 'incorrect' | 'correct' | 'revealed';
export const UNLOCKED_STAGE_KEY = 'learn-time-kids:unlockedStage';

export const curatedTargets = [
  [420, 510, 0, 210, 480],
  [435, 525, 30, 195, 525],
  [425, 500, 35, 235, 490],
  [427, 503, 41, 236, 494],
] as const;

export interface MissionState {
  stage: number;
  targets: number[];
  index: number;
  complete: boolean;
}

type Random = () => number;
type StorageReader = Pick<Storage, 'getItem'>;
type StorageWriter = Pick<Storage, 'setItem'>;

function stepForStage(stage: number): number {
  if (!Number.isInteger(stage) || stage < 0 || stage >= stages.length) {
    throw new RangeError('Mission stage must be an integer from 0 to 3.');
  }
  const stageInfo = stages[stage];
  if (!stageInfo) throw new RangeError('Mission stage does not exist.');
  return stageInfo.step;
}

function candidatesFor(index: number, step: number): number[] {
  const routine = missionRoutines[index];
  if (!routine) throw new RangeError('Mission stop does not exist.');
  const [start, end] = routine.window;
  const values = new Set<number>();
  for (let minutes24 = start; minutes24 <= end; minutes24 += step) {
    const time = normalize(minutes24);
    if (time % step === 0) values.add(time);
  }
  return [...values];
}

function precisionSlot(stage: number): number {
  return stage === 0 ? 1 : 0;
}

function hasDistinguishingPrecision(stage: number, time: number): boolean {
  const minute = time % 60;
  if (stage === 0) return minute === 30;
  if (stage === 1) return minute === 15 || minute === 45;
  if (stage === 2) return minute % 15 !== 0;
  return minute % 5 !== 0;
}

export function isValidMissionTarget(stage: number, index: number, time: number): boolean {
  const step = stages[stage]?.step;
  if (!step || !Number.isInteger(index) || index < 0 || index >= missionRoutines.length
    || !Number.isInteger(time) || time < 0 || time >= 720 || time % step !== 0) return false;
  return candidatesFor(index, step).includes(time);
}

function validateTargets(stage: number, targets: readonly number[]): void {
  stepForStage(stage);
  if (targets.length !== missionRoutines.length
    || targets.some((time, index) => !isValidMissionTarget(stage, index, time))) {
    throw new RangeError('Mission schedule must contain five stage-valid times in their routine windows.');
  }
  if (!hasDistinguishingPrecision(stage, targets[precisionSlot(stage)]!)) {
    throw new RangeError('Mission schedule must include the selected stage’s distinguishing precision.');
  }
}

function createMission(stage: number, targets: readonly number[], index = 0): MissionState {
  validateTargets(stage, targets);
  return { stage, targets: [...targets], index, complete: index === missionRoutines.length };
}

export function startMission(stage: number): MissionState {
  const targets = curatedTargets[stage];
  if (!targets) {
    stepForStage(stage);
    throw new RangeError('Mission schedule does not exist.');
  }
  return createMission(stage, targets);
}

function choose<T>(values: readonly T[], random: Random): T {
  if (values.length === 0) throw new Error('No valid mission time is available.');
  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError('Random source must return a value from 0 up to (but not including) 1.');
  }
  const selected = values[Math.floor(sample * values.length)];
  if (selected === undefined) throw new Error('Random mission time selection failed.');
  return selected;
}

function generateTargets(stage: number, previous: readonly number[], random: Random): number[] {
  const step = stepForStage(stage);
  if (previous.length !== missionRoutines.length) {
    throw new RangeError('Previous mission must have five targets.');
  }
  const used = new Set<number>();
  const targets = missionRoutines.map((_, index) => {
    let candidates = candidatesFor(index, step).filter(time => time !== previous[index] && !used.has(time));
    if (index === precisionSlot(stage)) {
      candidates = candidates.filter(time => hasDistinguishingPrecision(stage, time));
    }
    const time = choose(candidates, random);
    used.add(time);
    return time;
  });
  validateTargets(stage, targets);
  return targets;
}

export function replayMission(mission: MissionState, random: Random = Math.random): MissionState {
  if (!mission.complete) throw new Error('Only a completed mission can be replayed.');
  return createMission(mission.stage, generateTargets(mission.stage, mission.targets, random));
}

export function replaceMissionTarget(mission: MissionState, random: Random = Math.random): MissionState {
  if (mission.complete) throw new Error('A completed mission has no current stop to replace.');
  const step = stepForStage(mission.stage);
  const index = mission.index;
  let candidates = candidatesFor(index, step).filter(time => time !== mission.targets[index]
    && !mission.targets.some((target, stop) => stop !== index && target === time));
  if (index === precisionSlot(mission.stage)) {
    candidates = candidates.filter(time => hasDistinguishingPrecision(mission.stage, time));
  }
  const targets = [...mission.targets];
  targets[index] = choose(candidates, random);
  return createMission(mission.stage, targets, index);
}

export function advanceMission(mission: MissionState, outcome: MissionOutcome): MissionState {
  if (mission.complete) throw new Error('A completed mission cannot advance.');
  if (outcome !== 'correct') throw new Error('A mission stop advances only after a correct answer.');
  return createMission(mission.stage, mission.targets, mission.index + 1);
}

export function unlockAfterMission(unlockedStage: number, mission: MissionState): number {
  stepForStage(unlockedStage);
  if (!mission.complete) throw new Error('A mission must be complete before unlocking a stage.');
  return mission.stage === unlockedStage && unlockedStage < stages.length - 1
    ? unlockedStage + 1 : unlockedStage;
}

export function loadUnlockedStage(storage: StorageReader): number {
  const stored = storage.getItem(UNLOCKED_STAGE_KEY);
  if (stored === null || !/^(0|[1-3])$/.test(stored)) return 0;
  return Number(stored);
}

export function saveUnlockedStage(storage: StorageWriter, stage: number): void {
  stepForStage(stage);
  storage.setItem(UNLOCKED_STAGE_KEY, String(stage));
}

for (const [stage, targets] of curatedTargets.entries()) validateTargets(stage, targets);
