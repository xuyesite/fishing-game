// input.js — mouse and keyboard, translated into lake coordinates and a
// small event queue. One "action" (Space or the mouse button) does the
// casting, striking and reeling; letter keys open panels.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, down: false },
    spaceDown: false,
    events: [],
  };

  function toLake(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLake(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLake(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.events.push({ type: 'press', source: 'mouse', x: p.x, y: p.y });
  });
  window.addEventListener('pointerup', () => {
    if (!input.mouse.down) return;
    input.mouse.down = false;
    input.events.push({ type: 'release', source: 'mouse', x: input.mouse.x, y: input.mouse.y });
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) {
        input.spaceDown = true;
        input.events.push({ type: 'press', source: 'key', x: input.mouse.x, y: input.mouse.y });
      }
    } else if (!event.repeat) {
      input.events.push({ type: 'key', key: event.key.toLowerCase() });
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      input.spaceDown = false;
      input.events.push({ type: 'release', source: 'key', x: input.mouse.x, y: input.mouse.y });
    }
  });

  input.actionHeld = () => input.mouse.down || input.spaceDown;
  input.drain = () => input.events.splice(0, input.events.length);
  return input;
}

export function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
