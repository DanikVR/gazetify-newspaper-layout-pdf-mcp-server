// Gazetify — Claude рядом. The bridge between the editor's page and the extension: the page says «open Claude with
// this task» or «show the chat of this task», the answer goes back. Nothing of the page is read.
document.documentElement.dataset.gzExt = chrome.runtime.getManifest().version;
window.addEventListener('message', (e) => {
  if (e.source !== window || e.origin !== location.origin) return;
  const d = e.data;
  if (!d || d.gz !== 'claude' || typeof d.n !== 'number') return;
  const back = (r) => window.postMessage({ gz: 'claude-re', n: d.n, ...r }, location.origin);
  try {
    chrome.runtime.sendMessage({ do: String(d.do || ''), url: String(d.url || ''), task: Number(d.task) || 0, w: Number(d.w) || 0 }).then((r) => back(r || { ok: false }), () => back({ ok: false }));
  } catch { back({ ok: false }); }   // the extension was reloaded: this page must be reloaded too
});
// the icon of the extension was pressed: the same as the button «Claude» of the page — its chat comes beside
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.do !== 'icon') return;
  const b = document.querySelector('.cl-badge.in-rail') || document.querySelector('.cl-badge');
  if (b) b.click();
  reply({ ok: !!b });
});
