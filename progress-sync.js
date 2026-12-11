'use strict';

const progressEndpoint = 'https://orie-5780-completion-api.jx466.chatgpt.site/api/progress';
const progressQueueKey = 'orie5780-shared-progress-pending:';

function createCompletionSync(validKeys, onChange) {
  const allowedKeys = new Set(validKeys);
  const pending = new Map();
  let snapshot = null;
  let readError = false;
  let writeError = false;
  let reading;
  let writing = false;
  let writeTimer;

  function queuedEntry(value) {
    try {
      const entry = JSON.parse(value);
      if (typeof entry?.checked === 'boolean' && typeof entry.id === 'string') return entry;
    } catch {}
    return null;
  }

  function readQueue() {
    for (const key of allowedKeys) {
      try {
        const entry = queuedEntry(localStorage.getItem(progressQueueKey + key));
        if (entry) pending.set(key, entry);
      } catch {}
    }
  }

  function addChange(key, checked) {
    const entry = {checked, id:crypto.randomUUID()};
    pending.set(key,entry);
    try { localStorage.setItem(progressQueueKey + key,JSON.stringify(entry)); }
    catch {}
  }

  function considerPublished(key, entry) {
    if (pending.get(key)?.id === entry.id) pending.delete(key);
    try {
      const current = queuedEntry(localStorage.getItem(progressQueueKey + key));
      if (current?.id === entry.id) localStorage.removeItem(progressQueueKey + key);
    } catch {}
  }

  async function request(changes) {
    const response = await fetch(progressEndpoint,{
      method: changes ? 'POST' : 'GET',
      headers: changes ? {'Content-Type':'application/json'} : undefined,
      body: changes ? JSON.stringify({changes}) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('Completion request failed');
    const value = await response.json();
    if (!Number.isSafeInteger(value.revision) || value.revision < 0 || !Array.isArray(value.complete)
      || value.complete.some(key => !allowedKeys.has(key))) throw new Error('Invalid completion data');
    if (!snapshot || value.revision >= snapshot.revision) {
      snapshot = {revision:value.revision,complete:new Set(value.complete)};
    }
    readError = false;
  }

  function refresh() {
    if (!reading) {
      reading = request()
        .catch(() => { readError = true; })
        .finally(() => { reading = null; onChange(); });
      onChange();
    }
    return reading;
  }

  function scheduleWrite() {
    clearTimeout(writeTimer);
    writeTimer = setTimeout(flush,250);
  }

  async function flush() {
    if (writing || !pending.size) return;
    writing = true;
    writeError = false;
    const batch = [...pending];
    onChange();
    try {
      await request(Object.fromEntries(batch.map(([key,entry]) => [key,entry.checked])));
      for (const [key,entry] of batch) considerPublished(key,entry);
      if (pending.size) scheduleWrite();
    } catch {
      writeError = true;
    } finally {
      writing = false;
      onChange();
    }
  }

  function mark(key, checked) {
    if (!allowedKeys.has(key)) return;
    addChange(key,checked);
    scheduleWrite();
    onChange();
  }

  function includeSaved(keys) {
    for (const key of keys) if (allowedKeys.has(key) && !pending.has(key) && !snapshot?.complete.has(key)) addChange(key,true);
    scheduleWrite();
    onChange();
  }

  function update() {
    if (!document.hidden) {
      refresh();
      flush();
    }
  }

  function start() {
    try { sessionStorage.removeItem('orie5780-shared-progress-session'); }
    catch {}
    readQueue();
    update();
    setInterval(update,5000);
    document.addEventListener('visibilitychange',update);
    window.addEventListener('online',update);
    window.addEventListener('storage',event => {
      if (!event.key?.startsWith(progressQueueKey)) return;
      const key = event.key.slice(progressQueueKey.length);
      if (!allowedKeys.has(key)) return;
      const next = queuedEntry(event.newValue);
      if (next) pending.set(key,next);
      else {
        const previous = queuedEntry(event.oldValue);
        if (pending.get(key)?.id === previous?.id) pending.delete(key);
        refresh();
      }
      onChange();
    });
  }

  return {
    start, refresh, mark, flush, includeSaved,
    isComplete: key => pending.get(key)?.checked ?? (snapshot?.complete.has(key) || false),
    get state() {
      return {snapshot,pending:pending.size,reading:Boolean(reading),writing,readError,writeError};
    }
  };
}
