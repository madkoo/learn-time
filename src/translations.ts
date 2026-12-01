import { clock, feedback, handPositions } from './time';

export type Language = 'en' | 'et';

const en = {
  title: 'Time to learn',
  description: 'Explore clocks and practise telling the time, at your own pace.',
  subtitle: 'A little clock. A whole day to discover.',
  activities: 'Clock activities',
  explore: 'Explore', read: 'Read the clock', set: 'Set the clock', missions: 'Missions',
  hourKey: 'Short hand: hours', minuteKey: 'Long hand: minutes',
  dragTip: 'Move the short hand for hours. Move the long hand for minutes. Or use the buttons.',
  exploreTask: 'Make the hands move.', readTask: 'What time is it?', setTask: 'Can you set this time?',
  exploreInstruction: 'Watch how the short hand moves as the minutes go by.',
  readInstruction: 'Look at both hands. Choose the matching time.',
  setInstruction: 'Move the hands, then check your clock.',
  current: 'Current time', target: 'Time to set',
  hour: 'Hour hand', minute: 'Minute hand',
  backHour: 'Back one hour', forwardHour: 'Forward one hour',
  minusHour: '-1 hour', plusHour: '+1 hour',
  timeChoices: 'Time choices', check: 'Check my clock', reveal: 'Show me', next: 'Next clock',
  contrast: 'Higher contrast', grownups: 'For grown-ups', practice: 'Practise these times',
  hints: 'Give hints after a try',
  privacy: 'No timers, scores, accounts, or analytics. This tab stores only the highest unlocked stage.',
  retry: 'Not quite yet. Have another try.',
  hourHint: 'Look at the short hour hand. Use the last number it has passed, even when it is close to the next one.',
  minuteHint: 'Look at the long minute hand. Count five minutes for each big number, starting at 12. Each small tick adds one minute.',
  success: 'You found it!', correctChoice: 'Correct answer',
  stages: ['Hours and half-hours', 'Quarter-hours', 'Five minutes', 'Every minute'],
  minuteStep: (n: number, forward: boolean) => `${forward ? 'Forward' : 'Back'} ${n} ${n === 1 ? 'minute' : 'minutes'}`,
  minuteButton: (n: number, forward: boolean) => `${forward ? '+' : '-'}${n} min`,
  correct: (time: string) => `You found it! The time is ${time}.`,
  timeIs: (time: string) => `The time is ${time}.`,
  clockShowing: (time: string, hands: string) => `Clock showing ${time}. ${hands}`,
  hands: (p: ReturnType<typeof handPositions>) => {
    const short = p.exactHour ? `on ${p.hour}` : `between ${p.hour} and ${p.next}`;
    const long = p.ticks === 0 ? `on ${p.minuteNumber}`
      : `${p.ticks} small ${p.ticks === 1 ? 'tick' : 'ticks'} past ${p.minuteNumber}`;
    return `Short hour hand ${short}. Long minute hand ${long}.`;
  },
  missionTitle: "Tock's Day",
  missionIntro: 'Help Tock through five moments in the day. Read or set each clock.',
  missionPath: 'Five moments in the day',
  routineNames: ['Breakfast', 'Going out', 'Lunch', 'Play', 'Bedtime'],
  stopOf: (number: number, name: string) => `Stop ${number} of 5: ${name}`,
  dayComplete: 'All five stops are complete.',
  pathDone: 'Done', pathCurrent: 'Now', pathUpcoming: 'Coming up',
  sceneCaption: 'Tock helps the day unfold one stop at a time.',
  continue: 'Continue', tryAnotherClock: 'Try another clock', stop: 'Stop',
  missionReset: 'The stage changed, so this mission started again. Your unlocked stages are unchanged.',
  missionComplete: "Tock's day is complete!",
  missionCompleteBody: 'Replay the day, try the next stage, or stop here.',
  replayDay: 'Replay day',
  nextStage: (name: string) => `Next stage: ${name}`,
  unlockedNext: 'The next stage is unlocked.',
  unlockedNotSaved: 'The next stage is unlocked for now, but this tab could not save it.',
  dayPracticeComplete: 'This day is complete. You can replay it or choose another stage.',
  allStagesUnlocked: 'All stages are available.',
  storageUnavailable: 'This tab cannot save stage unlocks. You can still practise; new unlocks will be temporary.',
  tryThis: 'Try this in Explore',
  hideTryThis: 'Hide ideas',
  showTryThis: 'Show ideas',
  trySpin: 'Move the long hand all the way around. Watch the short hand.',
  tryOclock: 'Put the long hand on 12.',
  tryHalf: 'Put the long hand on 6.',
  exploreDiscovery: {
    spin: 'One hour passed. The long hand went all the way around.',
    oclock: "The long hand is on 12: it is an o'clock time.",
    half: 'The long hand is on 6: it is half past.',
  },
  spokenLabel: 'In words',
};

type Translation = { [K in keyof typeof en]: (typeof en)[K] };

const et: Translation = {
  title: 'Õpime kella',
  description: 'Uuri kella ja harjuta kellaaja lugemist omas tempos.',
  subtitle: 'Väike kell. Terve päev avastamiseks.',
  activities: 'Kellategevused',
  explore: 'Uuri kella', read: 'Loe kella', set: 'Sea kell', missions: 'Missioonid',
  hourKey: 'Lühike tunniosuti', minuteKey: 'Pikk minutiosuti',
  dragTip: 'Liiguta lühikest osutit tundide jaoks. Liiguta pikka osutit minutite jaoks. Võid kasutada ka nuppe.',
  exploreTask: 'Pane osutid liikuma.', readTask: 'Mis kell on?', setTask: 'Kas oskad selle kellaaja seada?',
  exploreInstruction: 'Vaata, kuidas lühike osuti minutite möödudes liigub.',
  readInstruction: 'Vaata mõlemat osutit. Vali sobiv kellaaeg.',
  setInstruction: 'Liiguta osuteid ja kontrolli siis oma kella.',
  current: 'Praegune kellaaeg', target: 'Seatav kellaaeg',
  hour: 'Tunniosuti', minute: 'Minutiosuti',
  backHour: 'Üks tund tagasi', forwardHour: 'Üks tund edasi',
  minusHour: '-1 tund', plusHour: '+1 tund',
  timeChoices: 'Kellaaegade valikud', check: 'Kontrolli mu kella', reveal: 'Näita mulle', next: 'Järgmine kell',
  contrast: 'Suurem kontrast', grownups: 'Täiskasvanutele', practice: 'Harjuta neid kellaaegu',
  hints: 'Anna pärast proovimist vihjeid',
  privacy: 'Taimerit, punkte, kontosid ega analüütikat pole. Selles vahekaardis hoitakse ainult avatud taset.',
  retry: 'Veel mitte päris. Proovi uuesti.',
  hourHint: 'Vaata lühikest tunniosutit. Vali viimane number, millest see on möödunud, isegi kui see on järgmise numbri lähedal.',
  minuteHint: 'Vaata pikka minutiosutit. Loenda iga suure numbri kohta viis minutit, alustades 12 juurest. Iga väike kriips lisab ühe minuti.',
  success: 'Leidsid õige aja!', correctChoice: 'Õige vastus',
  stages: ['Täis- ja pooltunnid', 'Veerandtunnid', 'Viie minuti kaupa', 'Iga minut'],
  minuteStep: (n, forward) => `${n} ${n === 1 ? 'minut' : 'minutit'} ${forward ? 'edasi' : 'tagasi'}`,
  minuteButton: (n, forward) => `${forward ? '+' : '-'}${n} min`,
  correct: time => `Leidsid õige aja! Kell on ${time}.`,
  timeIs: time => `Kell on ${time}.`,
  clockShowing: (time, hands) => `Kell näitab ${time}. ${hands}`,
  hands: p => {
    const short = p.exactHour ? `numbril ${p.hour}` : `numbrite ${p.hour} ja ${p.next} vahel`;
    const long = p.ticks === 0 ? `numbril ${p.minuteNumber}`
      : `${p.ticks} ${p.ticks === 1 ? 'väike kriips' : 'väikest kriipsu'} pärast numbrit ${p.minuteNumber}`;
    return `Lühike tunniosuti on ${short}. Pikk minutiosuti on ${long}.`;
  },
  missionTitle: 'Tocki päev',
  missionIntro: 'Aita Tockil päeva jooksul kella lugeda ja seada.',
  missionPath: 'Viis päevahetke',
  routineNames: ['Hommikusöök', 'Õue minek', 'Lõuna', 'Mänguaeg', 'Magamaminek'],
  stopOf: (number, name) => `Peatus ${number} / 5: ${name}`,
  dayComplete: 'Kõik viis peatust on läbitud.',
  pathDone: 'Valmis', pathCurrent: 'Praegu', pathUpcoming: 'Järgmisena',
  sceneCaption: 'Tock aitab päeval peatushaaval edasi minna.',
  continue: 'Jätka', tryAnotherClock: 'Proovi teist kella', stop: 'Lõpeta',
  missionReset: 'Tase muutus ja missioon algas uuesti. Avatud tasemed jäid alles.',
  missionComplete: 'Tocki päev on läbi!',
  missionCompleteBody: 'Võid päeva korrata, proovida järgmist taset või lõpetada.',
  replayDay: 'Korda päeva',
  nextStage: name => `Järgmine tase: ${name}`,
  unlockedNext: 'Järgmine tase on avatud.',
  unlockedNotSaved: 'Järgmine tase on praegu avatud, kuid seda ei saanud selles vahekaardis salvestada.',
  dayPracticeComplete: 'Päev on läbi. Võid seda korrata või valida teise taseme.',
  allStagesUnlocked: 'Kõik tasemed on avatud.',
  storageUnavailable: 'Selles vahekaardis ei saa tasemeid salvestada. Harjutada saab ikka, kuid uued avamised kehtivad ainult praeguse seansi ajal.',
  tryThis: 'Proovi kellaga mängides',
  hideTryThis: 'Peida mõtted',
  showTryThis: 'Näita mõtteid',
  trySpin: 'Keera pikka osutit täisring. Vaata lühikest osutit.',
  tryOclock: 'Pane pikk osuti 12 peale.',
  tryHalf: 'Pane pikk osuti 6 peale.',
  exploreDiscovery: {
    spin: 'Möödus üks tund. Pikk osuti tegi täisringi.',
    oclock: 'Pikk osuti on 12 peal: kell on täistund.',
    half: 'Pikk osuti on 6 peal: kell on pool.',
  },
  spokenLabel: 'Sõnadega',
};

export const translations: Record<Language, Translation> = { en, et };
export type TextKey = {
  [K in keyof Translation]: Translation[K] extends string ? K : never
}[keyof Translation];

export function describeHands(minutes: number, language: Language): string {
  return translations[language].hands(handPositions(minutes));
}

export function answerMessage(answer: number, target: number, language: Language, hints: boolean): string {
  const t = translations[language];
  const result = feedback(answer, target);
  return result === 'correct' ? t.correct(clock(target).digital) : hints ? t[result] : t.retry;
}

const wordsEn = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const wordsEt = ['kaksteist', 'üks', 'kaks', 'kolm', 'neli', 'viis', 'kuus', 'seitse', 'kaheksa', 'üheksa', 'kümme', 'üksteist'];

export function spokenTime(minutes: number, language: Language): string | undefined {
  const { hour, minute } = clock(minutes);
  const next = hour % 12 + 1;
  if (language === 'en') {
    const word = (value: number) => wordsEn[value % 12];
    if (minute === 0) return `${word(hour)} o'clock`;
    if (minute === 15) return `quarter past ${word(hour)}`;
    if (minute === 30) return `half past ${word(hour)}`;
    if (minute === 45) return `quarter to ${word(next)}`;
    return undefined;
  }
  const word = (value: number) => wordsEt[value % 12];
  if (minute === 0) return word(hour);
  if (minute === 15) return `veerand ${word(next)}`;
  if (minute === 30) return `pool ${word(next)}`;
  if (minute === 45) return `kolmveerand ${word(next)}`;
  return undefined;
}
