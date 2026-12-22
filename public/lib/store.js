import { clean, fresh } from './backup.js';
const KEY = 'vazifa:v1';
let state;
try { state = clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { state = fresh(); }
export const get = () => state;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
export function replace(next) { state = next; return save(); }
export function wipe() { state = fresh(); try { localStorage.removeItem(KEY); } catch { /* storage is blocked, so nothing was kept */ } }
