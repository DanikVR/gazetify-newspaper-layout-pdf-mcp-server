// Gazetify — Claude рядом. Puts Claude to the right of the editor, in the same window: the split view of Chrome
// (tabs.create with splitWithTabId, Chrome 155+). In an older Chrome Claude opens as the next tab.
// Each task gets a tab of its own (a chat that is still working is never navigated away); the tab of a task is
// remembered, so the pin on the page brings that very chat back beside the editor.
const CAN_SPLIT = typeof chrome.tabs.createSplit === 'function';
const mem = {
  async get() { return (await chrome.storage.session.get('tasks')).tasks || {}; },
  async put(task, tabId) { if (!task) return; const t = await this.get(); t[task] = tabId; const ids = Object.keys(t); for (const k of ids.slice(0, Math.max(0, ids.length - 60))) delete t[k]; await chrome.storage.session.set({ tasks: t }); },
};
// only Claude itself is ever opened, whatever the page asks for
const claudeUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'claude.ai' ? x.href : ''; } catch { return ''; } };
// the editor's tab leaves the split it stands in: the tab that was beside it stays open as an ordinary tab
async function free(tabId) {
  if (!CAN_SPLIT) return;
  const t = await chrome.tabs.get(tabId);
  if (t.splitViewId != null && t.splitViewId !== -1) try { await chrome.tabs.unsplit(t.splitViewId); } catch { /* already apart */ }
}
async function open(editor, url, task) {
  let tab = null, split = false;
  if (CAN_SPLIT) try { await free(editor.id); tab = await chrome.tabs.create({ url, splitWithTabId: editor.id }); split = true; } catch { tab = null; }
  if (!tab) { const e = await chrome.tabs.get(editor.id); tab = await chrome.tabs.create({ url, index: e.index + 1, windowId: e.windowId, openerTabId: e.id }); }
  await mem.put(task, tab.id);
  return { ok: true, split };
}
async function show(editor, task) {
  const id = (await mem.get())[task];
  if (!id) return { ok: false };
  let tab; try { tab = await chrome.tabs.get(id); } catch { return { ok: false }; }   // that chat was closed
  let e = await chrome.tabs.get(editor.id);
  if (CAN_SPLIT && tab.splitViewId !== -1 && tab.splitViewId === e.splitViewId) return { ok: true, split: true };   // already beside
  if (CAN_SPLIT) try {
    await free(e.id); if (tab.splitViewId !== -1) await chrome.tabs.unsplit(tab.splitViewId);
    e = await chrome.tabs.get(e.id);
    await chrome.tabs.move(id, { windowId: e.windowId, index: -1 }); await chrome.tabs.move(e.id, { index: -1 }); await chrome.tabs.move(id, { index: -1 });   // side by side, Claude to the right
    await chrome.tabs.createSplit([e.id, id]); await chrome.tabs.update(e.id, { active: true });
    return { ok: true, split: true };
  } catch { /* shown as a tab then */ }
  await chrome.tabs.update(id, { active: true });
  return { ok: true, split: false };
}
// Half a window is narrow, and a narrow Gazetify turns into its phone layout. Beside Claude it stays the computer one:
// the page is shown a little smaller (the zoom of this tab only), so that its width counts as WIDE points or more.
// The page tells its width on every resize; out of the split, or wide enough again — the zoom it had comes back.
const WIDE = 1000, SMALLEST = 0.6;
async function fit(editor, w) {
  if (!CAN_SPLIT || !(w > 0)) return { ok: false };
  const t = await chrome.tabs.get(editor.id), now = await chrome.tabs.getZoom(editor.id), real = w * now;   // the width at 100 %
  const zoomed = (await chrome.storage.session.get('zoomed')).zoomed || {}, mine = zoomed[editor.id];
  const need = t.splitViewId !== -1 && real / (mine?.was || 1) < WIDE;
  if (need) {
    const z = Math.max(SMALLEST, Math.round(real / WIDE * 100) / 100);
    if (Math.abs(z - now) < 0.03) return { ok: true, zoom: now };
    if (!mine) { zoomed[editor.id] = { was: now }; await chrome.storage.session.set({ zoomed }); await chrome.tabs.setZoomSettings(editor.id, { scope: 'per-tab' }); }
    await chrome.tabs.setZoom(editor.id, z);
    return { ok: true, zoom: z };
  }
  if (mine) { delete zoomed[editor.id]; await chrome.storage.session.set({ zoomed }); await chrome.tabs.setZoom(editor.id, mine.was); await chrome.tabs.setZoomSettings(editor.id, { scope: 'per-origin' }).catch(() => {}); return { ok: true, zoom: mine.was }; }
  return { ok: true, zoom: now };
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!sender.tab || !m) return;
  (async () => {
    if (m.do === 'show') return show(sender.tab, m.task);
    if (m.do === 'fit') return fit(sender.tab, m.w);
    if (m.do === 'open') { const url = claudeUrl(m.url); return url ? open(sender.tab, url, m.task) : { ok: false }; }
    return { ok: false };
  })().then(reply, () => reply({ ok: false }));
  return true;
});
// The icon in the toolbar: Claude comes beside the page. On Gazetify it is the chat of the open layout (the page
// itself opens it, with its own first words); the page did not answer — a new chat beside the tab.
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return;
  try { const r = await chrome.tabs.sendMessage(tab.id, { do: 'icon' }); if (r?.ok) return; } catch { /* not a Gazetify page, or it was not reloaded */ }
  try { await open(tab, 'https://claude.ai/new', 0); } catch { /* a page Chrome does not split */ }
});
