const { clipboard } = require('electron');

const history = [];
let timer;

function startClipboardWatcher(intervalMs = 1500, maxItems = 20) {
  let last = clipboard.readText();
  if (!timer) timer = setInterval(() => {
    const current = clipboard.readText();
    if (current && current !== last) {
      history.unshift(current);
      if (history.length > maxItems) history.pop();
      last = current;
    }
  }, intervalMs);
}

function stopClipboardWatcher() {
  if (timer) clearInterval(timer);
  timer = null;
}

function getClipboardHistory() { return history.slice(0, 10); }

module.exports = { startClipboardWatcher, stopClipboardWatcher, getClipboardHistory };