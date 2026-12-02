import { recordingCanvas } from './canvas-fixture.js';

export const fixture = recordingCanvas();
export const events = new Map();
export const frames = [];
globalThis.document = { getElementById() { return fixture.canvas; } };
globalThis.window = { addEventListener(name, callback) { events.set(name, callback); } };
globalThis.location = { search: '' };
globalThis.localStorage = { getItem() { return null; }, setItem() {} };
globalThis.requestAnimationFrame = callback => { frames.push(callback); };

export function press(code) { events.get('keydown')({ code, preventDefault() {} }); }
export function release(code) { events.get('keyup')({ code }); }
