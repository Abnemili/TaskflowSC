import { useSyncExternalStore } from 'react';

// The signed-in app's shared state: one plain object, replaced on every change,
// read by React through useAppState(). Screens change it only through act().
let state = {};
const listeners = new Set();

export const getState = () => state;
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  listeners.forEach(listener => listener());
}
export const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
export const useAppState = () => useSyncExternalStore(subscribe, getState, getState);

const actions = {};
export const registerActions = map => Object.assign(actions, map);
export function act(name, ...args) {
  if (!actions[name]) throw new Error(`Unknown app action: ${name}`);
  return actions[name](...args);
}
