import './styles.css';
import { angleDelta, choices, clock, feedback, normalize, question, stages, travel } from './time';
import { answerMessage, describeHands, spokenTime, translations, type Language, type TextKey } from './translations';
import { sceneNear, type Scene } from './scene';
import {
  advanceMission, loadUnlockedStage, missionRoutines, replaceMissionTarget, replayMission, saveUnlockedStage,
  startMission, unlockAfterMission, type MissionState,
} from './missions';
import { sceneSvg, skyBodies, tockSvg } from './art';

type Activity = 'explore' | 'read' | 'set' | 'missions';
type ClockMode = Exclude<Activity, 'missions'>;
type Outcome = 'unanswered' | 'incorrect' | 'correct' | 'revealed';
type ExplorePrompt = 'spin' | 'oclock' | 'half';

let activity: Activity = 'explore';
let mode: ClockMode = 'explore';
let stage = 0;
let time = 450;
let target = 450;
let outcome: Outcome = 'unanswered';
let lastAnswer: number | undefined;
let language: Language = 'et';
let mission: MissionState | undefined;
let missionReset = false;
let unlockNotice: 'unlocked' | 'notSaved' | 'practice' | 'allStages' = 'practice';
let unlockedStage = 0;
let storageFailed = false;
let burstTimer: ReturnType<typeof setTimeout> | undefined;
let exploreAnnouncement = false;
let exploreTravelled = 0;
let exploreMessage: ExplorePrompt | undefined;
let tryThisDismissed = false;
const completedExplorePrompts = new Set<ExplorePrompt>();
let tockMood: 'idle' | 'cheer' | 'think' = 'idle';

try {
  unlockedStage = loadUnlockedStage(window.sessionStorage);
} catch {
  storageFailed = true;
}
stage = unlockedStage;

function element<T extends Element>(selector: string, type: { new(...args: never[]): T }): T {
  const found = document.querySelector(selector);
  if (!(found instanceof type)) throw new Error(`Missing UI element: ${selector}`);
  return found;
}

const app = element('#app', HTMLElement);
const numerals = Array.from({ length: 12 }, (_, i) => {
  const angle = (i + 1) * Math.PI / 6;
  return `<text x="${160 + Math.sin(angle) * 113}" y="${160 - Math.cos(angle) * 113}">${i + 1}</text>`;
}).join('');
const ticks = Array.from({ length: 60 }, (_, i) => {
  const angle = i * Math.PI / 30;
  const radius = i % 5 === 0 ? 134 : 141;
  return `<line x1="${160 + Math.sin(angle) * radius}" y1="${160 - Math.cos(angle) * radius}"
    x2="${160 + Math.sin(angle) * 147}" y2="${160 - Math.cos(angle) * 147}" class="${i % 5 === 0 ? 'major' : 'tick'}"/>`;
}).join('');

app.innerHTML = `
  <header><h1 data-text="title"></h1><p data-text="subtitle"></p>
    <label class="language" for="language">Language / Keel
      <select id="language"><option value="et">Eesti</option><option value="en">English</option></select>
    </label>
  </header>
  <nav id="activities" data-label="activities">
    <button data-mode="explore" aria-pressed="true">
      <svg class="activity-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>
      <span data-text="explore"></span>
    </button>
    <button data-mode="read" aria-pressed="false">
      <svg class="activity-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>
      <span data-text="read"></span>
    </button>
    <button data-mode="set" aria-pressed="false">
      <svg class="activity-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3 3M17 4l3 3"/></svg>
      <span data-text="set"></span>
    </button>
    <button data-mode="missions" aria-pressed="false">
      <svg class="activity-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2M4 5l2 2"/></svg>
      <span data-text="missions"></span>
    </button>
  </nav>
  <section id="mission-panel" class="mission-panel" aria-labelledby="mission-title" hidden>
    <div class="mission-heading">
      <div>
        <h2 id="mission-title" data-text="missionTitle"></h2>
        <p data-text="missionIntro"></p>
        <p id="mission-stop-label"></p>
        <p id="mission-reset-note" role="status" aria-live="polite"></p>
      </div>
      <button id="stop-mission" data-text="stop"></button>
    </div>
    <ol id="mission-path" data-label="missionPath"></ol>
  </section>
  <section id="scene" class="scene" role="group" aria-labelledby="mission-stop-label tock-says" hidden>
    ${sceneSvg()}<div class="sky-bodies">${skyBodies()}</div>
    <div class="tock-wrap">${tockSvg()}</div>
    <p id="tock-says" data-text="sceneCaption"></p>
  </section>
  <section id="mission-complete" class="mission-complete" aria-labelledby="mission-complete-title" hidden>
    <h2 id="mission-complete-title" tabindex="-1" data-text="missionComplete"></h2>
    <p data-text="missionCompleteBody"></p>
    <p id="unlock-note" role="status"></p>
    <div class="actions">
      <button id="replay-day" data-text="replayDay"></button>
      <button id="next-stage" class="primary"></button>
      <button id="stop-completed" data-text="stop"></button>
    </div>
  </section>
  <section class="workbench" aria-labelledby="task">
    <div class="task-intro">
      <h2 id="task" tabindex="-1">Make the hands move.</h2>
      <p id="instruction">Watch how the short hand moves as the minutes go by.</p>
      <div id="try-this" class="try-this" hidden>
        <h3 data-text="tryThis"></h3>
        <ul>
          <li data-text="trySpin"></li>
          <li data-text="tryOclock"></li>
          <li data-text="tryHalf"></li>
        </ul>
        <button id="hide-try-this" data-text="hideTryThis"></button>
      </div>
      <button id="show-try-this" data-text="showTryThis" hidden></button>
    </div>
    <div class="clock-area">
      <div id="clock-surface">
        <svg id="clock" viewBox="0 0 320 320" role="img" aria-label="Teaching clock">
          <circle cx="160" cy="160" r="155" class="face"/>
          <g aria-hidden="true">${ticks}${numerals}
            <g id="hour-hand"><path d="M150 170 L150 104 L160 91 L170 104 L170 170 Z" class="hour"/>
              <circle cx="160" cy="112" r="5" class="grab-cue"/></g>
            <g id="minute-hand"><line x1="160" y1="178" x2="160" y2="49" class="minute"/>
              <circle cx="160" cy="65" r="5" class="grab-cue"/></g>
            <circle cx="160" cy="160" r="20" class="hub"/>
          </g>
        </svg>
        <div id="hour-target" class="hand-target" aria-hidden="true"><div class="hit" data-hand="hour"></div></div>
        <div id="minute-target" class="hand-target" aria-hidden="true"><div class="hit" data-hand="minute"></div></div>
        <div class="hub-mask" aria-hidden="true"></div>
      </div>
      <div id="burst" aria-hidden="true" hidden>★ ✦ ★ ✦ ★</div>
      <div class="key"><span id="hour-key"><b class="hour-key"></b><span data-text="hourKey"></span></span><span id="minute-key"><b class="minute-key"></b><span data-text="minuteKey"></span></span></div>
      <p id="drag-tip" data-text="dragTip"></p>
    </div>
    <div class="practice">
      <div id="readout" class="readout" aria-label="Current time">7:30</div>
      <p id="spoken" class="spoken"></p>
      <div id="controls">
        <fieldset><legend data-text="hour"></legend>
          <button data-step="-60" data-label="backHour" data-text="minusHour"></button>
          <button data-step="60" data-label="forwardHour" data-text="plusHour"></button>
        </fieldset>
        <fieldset><legend data-text="minute"></legend>
          <button id="minute-back" data-step="-30">-30 min</button>
          <button id="minute-forward" data-step="30">+30 min</button>
        </fieldset>
      </div>
      <div id="choices" class="choices" role="group" data-label="timeChoices" hidden></div>
      <div id="success" class="success-card" hidden>
        <span aria-hidden="true">✓</span> <strong data-text="success"></strong>
        <div id="success-time"></div>
      </div>
      <div class="actions">
        <button id="check" class="primary" data-text="check" hidden></button>
        <button id="reveal" data-text="reveal" hidden></button>
        <button id="next" data-text="next" hidden></button>
      </div>
      <p id="status" role="status" aria-live="polite" aria-atomic="true"></p>
    </div>
  </section>
  <footer>
    <label class="preference"><input id="contrast" type="checkbox"><span data-text="contrast"></span></label>
    <details><summary data-text="grownups"></summary>
      <label for="stage" data-text="practice"></label>
      <select id="stage">${stages.map((_, i) => `<option value="${i}"></option>`).join('')}</select>
      <label class="preference"><input id="hints" type="checkbox" checked><span data-text="hints"></span></label>
      <p id="storage-note" role="status" aria-live="polite" hidden></p>
      <p data-text="privacy"></p>
    </details>
  </footer>`;

const svg = element('#clock', SVGSVGElement);
const clockSurface = element('#clock-surface', HTMLElement);
const hourTarget = element('#hour-target', HTMLElement);
const minuteTarget = element('#minute-target', HTMLElement);
const hourHand = element('#hour-hand', SVGGElement);
const minuteHand = element('#minute-hand', SVGGElement);
const status = element('#status', HTMLElement);
const readout = element('#readout', HTMLElement);
const controls = element('#controls', HTMLElement);
const options = element('#choices', HTMLElement);
const check = element('#check', HTMLButtonElement);
const reveal = element('#reveal', HTMLButtonElement);
const next = element('#next', HTMLButtonElement);
const hints = element('#hints', HTMLInputElement);
const stepBack = element('#minute-back', HTMLButtonElement);
const stepForward = element('#minute-forward', HTMLButtonElement);
const workbench = element('.workbench', HTMLElement);
const sceneEl = element('#scene', HTMLElement);
const tockEl = element('.tock', SVGSVGElement);

function activeStep(): number {
  const stageInfo = stages[stage];
  if (!stageInfo) throw new RangeError(`Unknown stage: ${stage}`);
  return stageInfo.step;
}

function stopBurst() {
  clearTimeout(burstTimer);
  element('#burst', HTMLElement).hidden = true;
}

function clearOutcome() {
  outcome = 'unanswered';
  lastAnswer = undefined;
  exploreAnnouncement = false;
  status.textContent = '';
  tockMood = 'idle';
  stopBurst();
}

function currentScene(): Scene | undefined {
  if (activity !== 'missions' || !mission) return undefined;
  const stop = missionRoutines[Math.min(mission.index, missionRoutines.length - 1)];
  if (!stop) return undefined;
  return sceneNear(normalize(stop.anchor), stop.anchor);
}

function renderScene() {
  const sky = currentScene();
  sceneEl.hidden = !sky || activity !== 'missions';
  if (!sky) return;
  sceneEl.dataset.daypart = sky.daypart;
  sceneEl.dataset.body = sky.body;
  sceneEl.dataset.stars = String(sky.stars);
  sceneEl.dataset.lit = String(sky.windowLit);
  sceneEl.dataset.success = String(outcome === 'correct');
  const bodies = element('.sky-bodies', HTMLElement);
  bodies.style.setProperty('--x', `${8 + 84 * sky.x}%`);
  bodies.style.setProperty('--y', `${52 - 34 * sky.y}%`);
  tockEl.dataset.mood = tockMood;
}

function renderMission() {
  const active = activity === 'missions' && mission !== undefined;
  const completed = activity === 'missions' && mission?.complete === true;
  const t = translations[language];
  const panel = element('#mission-panel', HTMLElement);
  const summary = element('#mission-complete', HTMLElement);
  panel.hidden = !active;
  summary.hidden = !completed;
  element('#stop-mission', HTMLButtonElement).hidden = !active || completed;
  if (activity !== 'missions') return;
  const currentMission = mission;
  if (!currentMission) return;

  if (currentMission.complete) {
    element('#mission-stop-label', HTMLElement).textContent = t.dayComplete;
    element('#unlock-note', HTMLElement).textContent = unlockNotice === 'unlocked'
      ? t.unlockedNext
      : unlockNotice === 'notSaved'
        ? t.unlockedNotSaved
        : unlockNotice === 'allStages' ? t.allStagesUnlocked : t.dayPracticeComplete;
  } else {
    const routineName = t.routineNames[currentMission.index];
    if (!missionRoutines[currentMission.index] || !routineName) throw new Error('Current mission stop does not exist.');
    element('#mission-stop-label', HTMLElement).textContent =
      t.stopOf(currentMission.index + 1, routineName);
    element('#unlock-note', HTMLElement).textContent = '';
  }
  element('#mission-reset-note', HTMLElement).textContent = missionReset ? t.missionReset : '';
  const nextStage = element('#next-stage', HTMLButtonElement);
  nextStage.hidden = !completed || stage >= unlockedStage;
  if (completed && stage < unlockedStage) {
    const nextName = t.stages[stage + 1];
    if (!nextName) throw new Error('Unlocked next stage does not exist.');
    nextStage.textContent = t.nextStage(nextName);
  }

  const path = element('#mission-path', HTMLOListElement);
  path.replaceChildren(...missionRoutines.map((_, index) => {
    const item = document.createElement('li');
    const done = index < currentMission.index || (index === currentMission.index && outcome === 'correct') || currentMission.complete;
    const current = index === currentMission.index && !currentMission.complete;
    item.className = done ? 'complete' : current ? 'current' : 'upcoming';
    if (current) item.setAttribute('aria-current', 'step');
    const marker = document.createElement('span');
    marker.className = 'stop-marker';
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = done ? '✓' : current ? '●' : '○';
    const name = document.createElement('span');
    name.className = 'stop-name';
    name.textContent = t.routineNames[index]!;
    const state = document.createElement('span');
    state.className = 'stop-state';
    state.textContent = done ? t.pathDone : current ? t.pathCurrent : t.pathUpcoming;
    item.append(marker, name, state);
    return item;
  }));
}

function renderStatus() {
  const t = translations[language];
  const text = outcome === 'revealed'
    ? `${t.timeIs(clock(target).digital)} ${describeHands(target, language)}`
    : lastAnswer !== undefined && outcome !== 'unanswered'
      ? answerMessage(lastAnswer, target, language, hints.checked)
      : exploreMessage ? t.exploreDiscovery[exploreMessage]
        : exploreAnnouncement ? t.timeIs(clock(time).digital) : '';
  if (status.textContent !== text) status.textContent = text;
}

function draw() {
  const t = translations[language];
  const solved = outcome === 'correct' || outcome === 'revealed';
  const shown = mode === 'read' ? target : time;
  const c = clock(shown);
  hourHand.setAttribute('transform', `rotate(${c.hourDegrees} 160 160)`);
  minuteHand.setAttribute('transform', `rotate(${c.minuteDegrees} 160 160)`);
  element('#hour-target .hit', HTMLElement).style.transform = `rotate(${c.hourDegrees}deg)`;
  element('#minute-target .hit', HTMLElement).style.transform = `rotate(${c.minuteDegrees}deg)`;
  svg.setAttribute('aria-label', mode === 'explore' || solved
    ? t.clockShowing(c.digital, describeHands(shown, language))
    : describeHands(shown, language));
  readout.hidden = mode === 'read' && !solved;
  readout.textContent = clock(mode === 'set' && !solved ? target : shown).digital;
  readout.setAttribute('aria-label', mode === 'set' && !solved ? t.target : t.current);
  const spokenFor = mode === 'explore' ? time : mode === 'read' ? (solved ? target : undefined) : target;
  const spoken = spokenFor === undefined ? undefined : spokenTime(spokenFor, language);
  element('#spoken', HTMLElement).textContent = spoken ? `${t.spokenLabel}: ${spoken}` : '';
  controls.hidden = mode === 'read';
  element('#drag-tip', HTMLElement).hidden = mode === 'read';
  element('#try-this', HTMLElement).hidden = mode !== 'explore' || activity === 'missions' || tryThisDismissed;
  element('#show-try-this', HTMLButtonElement).hidden = mode !== 'explore' || activity === 'missions' || !tryThisDismissed;
  clockSurface.classList.toggle('draggable', mode === 'explore' || mode === 'set');
  hourTarget.classList.toggle('active-target', drag?.hand === 'hour');
  minuteTarget.classList.toggle('active-target', drag?.hand === 'minute');
  check.hidden = mode !== 'set' || solved;
  reveal.hidden = mode === 'explore' || outcome !== 'incorrect';
  next.hidden = mode === 'explore' || (activity === 'missions' && !(outcome === 'correct' || outcome === 'revealed'));
  next.classList.toggle('primary', outcome === 'correct');
  next.textContent = activity === 'missions'
    ? outcome === 'revealed' ? t.tryAnotherClock : t.continue
    : t.next;
  element('#success', HTMLElement).hidden = outcome !== 'correct';
  element('#success-time', HTMLElement).textContent = clock(target).digital;
  hourHand.classList.toggle('active-hand', drag?.hand === 'hour');
  minuteHand.classList.toggle('active-hand', drag?.hand === 'minute');
  const hint = outcome === 'incorrect' && hints.checked && lastAnswer !== undefined
    ? feedback(lastAnswer, target) : undefined;
  hourHand.classList.toggle('hint-hand', hint === 'hourHint');
  minuteHand.classList.toggle('hint-hand', hint === 'minuteHint');
  element('#hour-key', HTMLElement).classList.toggle('hint-key', hint === 'hourHint');
  element('#minute-key', HTMLElement).classList.toggle('hint-key', hint === 'minuteHint');
  options.querySelectorAll<HTMLButtonElement>('button').forEach(button => {
    const correct = outcome === 'correct' && Number(button.dataset.answer) === target;
    const label = button.dataset.digital;
    if (!label) throw new Error('Read choice is missing its accessible time label.');
    button.classList.toggle('correct-choice', correct);
    button.setAttribute('aria-disabled', String(solved));
    button.setAttribute('aria-label', correct ? `${label}. ${t.correctChoice}` : label);
    const marker = button.querySelector<HTMLElement>('.choice-check');
    if (marker) marker.hidden = !correct;
  });
  workbench.hidden = activity === 'missions' && mission?.complete === true;
  renderMission();
  renderScene();
}

function localize() {
  const t = translations[language];
  document.documentElement.lang = language;
  document.title = t.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t.description);
  document.querySelectorAll<HTMLElement>('[data-text]').forEach(node => {
    node.textContent = t[node.dataset.text as TextKey];
  });
  document.querySelectorAll<HTMLElement>('[data-label]').forEach(node => {
    const label = t[node.dataset.label as TextKey];
    node.setAttribute('aria-label', node instanceof HTMLButtonElement
      ? `${node.textContent} (${label})`
      : label);
  });
  element('#language', HTMLSelectElement).value = language;
  const stageSelect = element('#stage', HTMLSelectElement);
  stageSelect.querySelectorAll('option').forEach((option, i) => {
    option.textContent = t.stages[i] ?? '';
  });
  stageSelect.value = String(stage);
  const taskKey = `${mode}Task` as 'exploreTask' | 'readTask' | 'setTask';
  const instructionKey = `${mode}Instruction` as 'exploreInstruction' | 'readInstruction' | 'setInstruction';
  element('#task', HTMLElement).textContent = t[taskKey];
  element('#instruction', HTMLElement).textContent = t[instructionKey];
  const step = activeStep();
  stepBack.dataset.step = String(-step);
  stepForward.dataset.step = String(step);
  stepBack.textContent = t.minuteButton(step, false);
  stepForward.textContent = t.minuteButton(step, true);
  stepBack.setAttribute('aria-label', `${stepBack.textContent} (${t.minuteStep(step, false)})`);
  stepForward.setAttribute('aria-label', `${stepForward.textContent} (${t.minuteStep(step, true)})`);
  element('#storage-note', HTMLElement).hidden = !storageFailed;
  element('#storage-note', HTMLElement).textContent = t.storageUnavailable;
  document.querySelectorAll<HTMLElement>('[data-mode]').forEach(tab => {
    tab.setAttribute('aria-pressed', String(tab.dataset.mode === activity));
  });
  renderStatus();
  draw();
}

function makeChoices() {
  options.replaceChildren();
  for (const answer of choices(target, activeStep())) {
    const button = document.createElement('button');
    button.textContent = clock(answer).digital;
    button.dataset.answer = String(answer);
    button.dataset.digital = clock(answer).digital;
    const marker = document.createElement('span');
    marker.className = 'choice-check';
    marker.textContent = ' ✓';
    marker.setAttribute('aria-hidden', 'true');
    marker.hidden = true;
    button.append(marker);
    button.addEventListener('click', () => submit(answer));
    options.append(button);
  }
}

function newActivity() {
  const moveFocusToTask = activity === 'missions' && (
    document.activeElement === next ||
    element('#mission-complete', HTMLElement).contains(document.activeElement)
  );
  cancelDrag();
  clearOutcome();
  options.replaceChildren();
  if (mode !== 'explore') {
    exploreTravelled = 0;
    exploreMessage = undefined;
    tryThisDismissed = false;
    completedExplorePrompts.clear();
  }
  const step = activeStep();
  if (activity === 'missions') {
    if (!mission || mission.complete) throw new Error('An active mission is required to start a stop.');
    mode = mission.index % 2 === 0 ? 'read' : 'set';
    const nextTarget = mission.targets[mission.index];
    if (nextTarget === undefined) throw new Error('Mission target does not exist.');
    target = nextTarget;
    time = normalize(target + 60);
  } else if (mode === 'explore') {
    time = normalize(Math.round(time / step) * step);
    exploreTravelled = 0;
    exploreMessage = undefined;
    completedExplorePrompts.clear();
  } else {
    target = question(step, target);
    time = normalize(target + 60);
  }
  options.hidden = mode !== 'read';
  if (mode === 'read') makeChoices();
  localize();
  if (moveFocusToTask) element('#task', HTMLElement).focus();
}

function beginMission(selectedStage = stage, reset = false) {
  stage = selectedStage;
  mission = startMission(stage);
  missionReset = reset;
  unlockNotice = 'practice';
  activity = 'missions';
  mode = 'read';
  newActivity();
}

function startFreeActivity(selected: ClockMode) {
  mission = undefined;
  missionReset = false;
  activity = selected;
  mode = selected;
  newActivity();
}

function observeExploreMove(from: number, to: number, distance = travel(from, to)) {
  if (activity !== 'explore' || mode !== 'explore' || distance <= 0) return;
  exploreTravelled += distance;
  exploreMessage = undefined;
  const fromMinute = clock(from).minute;
  const toMinute = clock(to).minute;
  const prompt = fromMinute !== toMinute && toMinute === 0 && !completedExplorePrompts.has('oclock') ? 'oclock'
    : fromMinute !== toMinute && toMinute === 30 && !completedExplorePrompts.has('half') ? 'half'
      : exploreTravelled >= 60 && !completedExplorePrompts.has('spin') ? 'spin'
        : undefined;
  if (!prompt) return;
  completedExplorePrompts.add(prompt);
  exploreMessage = prompt;
}

function submit(answer: number) {
  if (mode === 'explore' || outcome === 'correct' || outcome === 'revealed') return;
  cancelDrag();
  lastAnswer = normalize(answer);
  outcome = lastAnswer === target ? 'correct' : 'incorrect';
  tockMood = outcome === 'correct' ? 'cheer' : 'think';
  if (outcome === 'correct' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element('#burst', HTMLElement).hidden = false;
    burstTimer = setTimeout(stopBurst, 900);
  }
  renderStatus();
  draw();
  if (outcome === 'correct') next.focus();
}

function finishMission() {
  if (!mission?.complete) throw new Error('Only a completed mission can be finished.');
  const nextUnlocked = unlockAfterMission(unlockedStage, mission);
  if (nextUnlocked > unlockedStage) {
    unlockedStage = nextUnlocked;
    unlockNotice = 'unlocked';
    try {
      saveUnlockedStage(window.sessionStorage, unlockedStage);
      storageFailed = false;
    } catch {
      storageFailed = true;
      unlockNotice = 'notSaved';
    }
  } else if (unlockedStage === stages.length - 1) {
    unlockNotice = 'allStages';
  } else {
    unlockNotice = 'practice';
  }
  localize();
  element('#mission-complete-title', HTMLElement).focus();
}

function continueActivity() {
  if (activity !== 'missions') {
    newActivity();
    return;
  }
  if (!mission) return;
  if (outcome === 'revealed') {
    mission = replaceMissionTarget(mission);
    newActivity();
    return;
  }
  if (outcome !== 'correct') return;
  mission = advanceMission(mission, outcome);
  missionReset = false;
  if (mission.complete) {
    finishMission();
    return;
  }
  newActivity();
}

function stopMission() {
  mission = undefined;
  missionReset = false;
  startFreeActivity('explore');
}

function renderStorageState() {
  const note = element('#storage-note', HTMLElement);
  note.hidden = !storageFailed;
  note.textContent = translations[language].storageUnavailable;
}

document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => {
  button.addEventListener('click', () => {
    const selected = button.dataset.mode as Activity;
    if (selected === 'missions') {
      if (activity !== 'missions') beginMission();
      return;
    }
    if (selected !== 'explore' && selected !== 'read' && selected !== 'set') {
      throw new Error('Unknown clock activity.');
    }
    startFreeActivity(selected);
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
  button.addEventListener('click', () => {
    cancelDrag();
    const before = time;
    time = normalize(time + Number(button.dataset.step));
    clearOutcome();
    exploreAnnouncement = mode === 'explore';
    observeExploreMove(before, time);
    draw();
    renderStatus();
  });
});

check.addEventListener('click', () => {
  cancelDrag();
  submit(time);
});

reveal.addEventListener('click', () => {
  if (outcome !== 'incorrect') return;
  cancelDrag();
  time = target;
  outcome = 'revealed';
  tockMood = 'think';
  renderStatus();
  draw();
  next.focus();
});

hints.addEventListener('change', () => {
  renderStatus();
  draw();
});

element('#hide-try-this', HTMLButtonElement).addEventListener('click', () => {
  tryThisDismissed = true;
  draw();
  element('#show-try-this', HTMLButtonElement).focus();
});
element('#show-try-this', HTMLButtonElement).addEventListener('click', () => {
  tryThisDismissed = false;
  draw();
  element('#hide-try-this', HTMLButtonElement).focus();
});

element('#language', HTMLSelectElement).addEventListener('change', event => {
  if (!(event.currentTarget instanceof HTMLSelectElement)) return;
  cancelDrag();
  language = event.currentTarget.value === 'en' ? 'en' : 'et';
  localize();
});

next.addEventListener('click', continueActivity);
element('#stop-mission', HTMLButtonElement).addEventListener('click', stopMission);
element('#stop-completed', HTMLButtonElement).addEventListener('click', stopMission);
element('#replay-day', HTMLButtonElement).addEventListener('click', () => {
  if (!mission?.complete) return;
  mission = replayMission(mission);
  missionReset = false;
  newActivity();
});
element('#next-stage', HTMLButtonElement).addEventListener('click', () => {
  if (!mission?.complete || stage >= unlockedStage) return;
  beginMission(stage + 1);
});

element('#stage', HTMLSelectElement).addEventListener('change', event => {
  if (!(event.currentTarget instanceof HTMLSelectElement)) return;
  const selected = Number(event.currentTarget.value);
  if (selected === stage) return;
  const reset = activity === 'missions' && mission !== undefined && !mission.complete;
  if (activity === 'missions') {
    beginMission(selected, reset);
  } else {
    stage = selected;
    localize();
    newActivity();
  }
});

element('#contrast', HTMLInputElement).addEventListener('change', event => {
  if (event.currentTarget instanceof HTMLInputElement) {
    document.body.classList.toggle('high-contrast', event.currentTarget.checked);
  }
});

let drag: {
  pointer: number;
  hand: string;
  start: number;
  angle: number;
  delta: number;
  travelled: number;
  outcome: Outcome;
  answer: number | undefined;
  announcement: boolean;
} | undefined;

function pointerPosition(event: PointerEvent) {
  const matrix = svg.getScreenCTM();
  if (!matrix) throw new Error('Cannot map pointer coordinates to the clock.');
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return {
    angle: (Math.atan2(point.x - 160, 160 - point.y) * 180 / Math.PI + 360) % 360,
    radius: Math.hypot(point.x - 160, point.y - 160),
  };
}

function cancelDrag() {
  if (!drag) return;
  time = drag.start;
  outcome = drag.outcome;
  lastAnswer = drag.answer;
  exploreAnnouncement = drag.announcement;
  const pointer = drag.pointer;
  drag = undefined;
  if (svg.hasPointerCapture(pointer)) svg.releasePointerCapture(pointer);
  draw();
  renderStatus();
}

clockSurface.addEventListener('pointerdown', event => {
  if (mode === 'read' || drag || event.button !== 0 || !(event.target instanceof HTMLElement)) return;
  let hand = event.target.dataset.hand;
  if (!hand) return;
  const { angle, radius } = pointerPosition(event);
  if (radius <= 20) return;
  const c = clock(time);
  const overlapping = Math.abs(angleDelta(c.hourDegrees, c.minuteDegrees)) < 12;
  hand = radius < 85 && (overlapping
    || Math.abs(angleDelta(angle, c.hourDegrees)) <= Math.abs(angleDelta(angle, c.minuteDegrees)))
    ? 'hour' : 'minute';
  drag = { pointer: event.pointerId, hand, start: time, angle, delta: 0, travelled: 0,
    outcome, answer: lastAnswer, announcement: exploreAnnouncement };
  svg.setPointerCapture(event.pointerId);
  event.preventDefault();
  draw();
});

svg.addEventListener('pointermove', event => {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { angle } = pointerPosition(event);
  drag.delta += angleDelta(drag.angle, angle);
  drag.angle = angle;
  const step = activeStep();
  const increment = drag.hand === 'hour'
    ? Math.round(drag.delta / 30) * 60
    : Math.round(drag.delta / 6 / step) * step;
  const before = time;
  time = normalize(drag.start + increment);
  drag.travelled += travel(before, time);
  draw();
});

svg.addEventListener('pointerup', event => {
  if (!drag || drag.pointer !== event.pointerId) return;
  const committed = drag;
  const changed = time !== committed.start;
  drag = undefined;
  svg.releasePointerCapture(event.pointerId);
  if (changed) clearOutcome();
  exploreAnnouncement = mode === 'explore';
  if (changed || committed.travelled > 0) {
    observeExploreMove(committed.start, time, committed.travelled || travel(committed.start, time));
  }
  draw();
  renderStatus();
});

svg.addEventListener('pointercancel', event => {
  if (drag?.pointer === event.pointerId) cancelDrag();
});
svg.addEventListener('lostpointercapture', event => {
  if (drag?.pointer === event.pointerId) cancelDrag();
});
window.addEventListener('resize', cancelDrag);
window.addEventListener('orientationchange', cancelDrag);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') cancelDrag();
});

renderStorageState();
localize();
document.body.classList.toggle('high-contrast', element('#contrast', HTMLInputElement).checked);
