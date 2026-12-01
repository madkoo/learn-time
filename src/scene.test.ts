import { describe, expect, it } from 'vitest';
import { freeScene, scene, sceneNear } from './scene';

describe('scene', () => {
  it('puts the sun low at 6:00, high at noon and the moon up at midnight', () => {
    expect(scene(6 * 60)).toMatchObject({ body: 'sun', x: 0 });
    expect(scene(12 * 60)).toMatchObject({ body: 'sun', daypart: 'day', x: 0.5, y: 1 });
    expect(scene(0)).toMatchObject({ body: 'moon', daypart: 'night', stars: true, y: 1 });
  });
  it('lights the window and shows stars after dark, not at noon', () => {
    expect(scene(21 * 60)).toMatchObject({ windowLit: true, stars: true });
    expect(scene(12 * 60)).toMatchObject({ windowLit: false, stars: false });
  });
  it('assumes a child-friendly am/pm on the 12-hour clock', () => {
    expect(freeScene(7 * 60 + 30).daypart).toBe('morning');
    expect(freeScene(0).daypart).toBe('day');       // 12:00
    expect(freeScene(3 * 60).daypart).toBe('day');  // 3:00 pm
    expect(freeScene(5 * 60).daypart).toBe('evening');
  });
  it('anchors a time to the am/pm of the story', () => {
    expect(sceneNear(7 * 60 + 58, 19 * 60 + 58).daypart).toBe('evening');
    expect(sceneNear(7 * 60 + 58, 7 * 60).daypart).toBe('morning');
  });
});
