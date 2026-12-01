import { describe, expect, it } from 'vitest';
import { answerMessage, describeHands, spokenTime, translations } from './translations';

const shape = (value: unknown): unknown => typeof value === 'object' && value !== null
  ? Object.fromEntries(Object.entries(value).map(([key, child]) => [key, shape(child)]))
  : typeof value === 'function' ? 'function' : typeof value;

describe('complete typed translations', () => {
  it('has matching nested keys and nonempty copy in English and Estonian', () => {
    expect(shape(translations.et)).toEqual(shape(translations.en));
    for (const translation of Object.values(translations)) {
      expect(translation.stages).toHaveLength(4);
      expect(translation.routineNames).toHaveLength(5);
      const walk = (value: unknown) => {
        if (typeof value === 'string') expect(value.trim().length).toBeGreaterThan(0);
        else if (typeof value === 'object' && value !== null) Object.values(value).forEach(walk);
      };
      walk(translation);
    }
  });

  it('localizes clock hands, feedback, and stage controls', () => {
    expect(describeHands(420, 'en')).toBe('Short hour hand on 7. Long minute hand on 12.');
    expect(describeHands(475, 'en')).toBe('Short hour hand between 7 and 8. Long minute hand on 11.');
    expect(describeHands(30, 'et')).toContain('numbrite 12 ja 1 vahel');
    expect(describeHands(420, 'et')).toContain('numbril 7');
    expect(describeHands(61, 'en')).toContain('1 small tick past 12');
    expect(describeHands(62, 'et')).toContain('2 väikest kriipsu pärast numbrit 12');
    expect(translations.et.minuteStep(1, true)).toBe('1 minut edasi');
    expect(translations.et.minuteStep(5, false)).toBe('5 minutit tagasi');
    expect(translations.et.minuteButton(15, true)).toBe('+15 min');
  });

  it('retains task-focused hints and numeric answers in both languages', () => {
    for (const language of ['en', 'et'] as const) {
      const translation = translations[language];
      expect(answerMessage(475, 475, language, false)).toBe(translation.correct('7:55'));
      expect(answerMessage(535, 475, language, true)).toBe(translation.hourHint);
      expect(answerMessage(470, 475, language, true)).toBe(translation.minuteHint);
      expect(answerMessage(470, 475, language, false)).toBe(translation.retry);
    }
  });
});

describe('spoken clock times', () => {
  const at = (hour: number, minute: number) => (hour % 12) * 60 + minute;
  it.each([
    [7, 0, "seven o'clock", 'seitse'],
    [7, 15, 'quarter past seven', 'veerand kaheksa'],
    [7, 30, 'half past seven', 'pool kaheksa'],
    [7, 45, 'quarter to eight', 'kolmveerand kaheksa'],
    [12, 0, "twelve o'clock", 'kaksteist'],
    [12, 15, 'quarter past twelve', 'veerand üks'],
    [12, 30, 'half past twelve', 'pool üks'],
    [12, 45, 'quarter to one', 'kolmveerand üks'],
    [11, 45, 'quarter to twelve', 'kolmveerand kaksteist'],
    [10, 15, 'quarter past ten', 'veerand üksteist'],
  ])('%i:%i follows each language convention', (hour, minute, english, estonian) => {
    expect(spokenTime(at(hour, minute), 'en')).toBe(english);
    expect(spokenTime(at(hour, minute), 'et')).toBe(estonian);
  });

  it('has wording for each hour, half, and quarter but not finer minutes', () => {
    for (let hour = 1; hour <= 12; hour++) for (const minute of [0, 15, 30, 45]) {
      expect(spokenTime(at(hour, minute), 'en')).toBeTruthy();
      expect(spokenTime(at(hour, minute), 'et')).toBeTruthy();
    }
    expect(spokenTime(at(7, 5), 'en')).toBeUndefined();
    expect(spokenTime(at(7, 59), 'et')).toBeUndefined();
  });
});
