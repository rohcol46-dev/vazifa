// Three ways to get a first draft, most private first: the AI on this computer, the one inside Chrome, or any AI chat you paste into.
import { buildMessages } from './essay.js';
export function pickWriter({ server, builtin, language }) {
  if (server?.available) return 'server';
  if (language !== 'English') return 'none'; // Chrome's own AI does not support any Indian language
  return builtin === 'available' ? 'builtin' : ['downloadable', 'downloading'].includes(builtin) ? 'download' : 'none';
}
export const promptText = args => buildMessages(args).map(m => m.content).join('\n\n');

const TEXT = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
export async function builtinState() { try { return await globalThis.LanguageModel?.availability(TEXT) || 'unavailable'; } catch { return 'unavailable'; } }
export async function* writeBuiltin(args, { signal, onprogress }) {
  const [system, user] = buildMessages(args);
  const session = await LanguageModel.create({ ...TEXT, signal, initialPrompts: [{ role: 'system', content: system.content }], monitor(m) { m.addEventListener('downloadprogress', e => onprogress?.(e.loaded)); } });
  try { const rd = session.promptStreaming(user.content, { signal }).getReader(); for (;;) { const { done, value } = await rd.read(); if (done) return; yield value; } } finally { session.destroy(); }
}
export async function* writeServer(args, { signal }) {
  const r = await fetch('api/draft', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: buildMessages(args) }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The draft could not be written');
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); for (;;) { const { done, value } = await rd.read(); if (done) return; yield value; }
}
