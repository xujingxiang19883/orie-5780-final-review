'use strict';

const progressRepository = 'xujingxiang19883/orie-5780-completion';
const progressIdentity = {
  name: 'xujingxiang19883',
  email: '122252536+xujingxiang19883@users.noreply.github.com'
};
const progressFilename = 'progress.json';
const progressQueueKey = 'orie5780-shared-progress-pending:';
const progressTabKey = 'orie5780-shared-progress-session';
const progressEndpoint = 'https://api.github.com/repos/' + progressRepository + '/contents/' + progressFilename;
const progressTokenSetup = 'https://github.com/settings/personal-access-tokens/new?name=ORIE+5780+Progress&target_name=xujingxiang19883&contents=write';

function createCompletionSync(validKeys, onChange) {
  const allowedKeys = new Set(validKeys);
  const pending = new Map();
  let snapshot = null;
  let token = '';
  let ownerMessage = '';
  let readError = false;
  let reading = false;
  let writing = false;
  let writeTimer;
  let inFlightRead;
  function readQueue() {
    for (const key of validKeys) {
      try {
        const entry = JSON.parse(localStorage.getItem(progressQueueKey + key) || 'null');
        if (typeof entry?.checked === 'boolean' && typeof entry.id === 'string') pending.set(key, entry);
      } catch {}
    }
  }

  function addChange(key, checked) {
    const entry = { checked, id: crypto.randomUUID() };
    pending.set(key, entry);
    try { localStorage.setItem(progressQueueKey + key, JSON.stringify(entry)); }
    catch {}
  }

  function considerPublished(key, entry) {
    if (pending.get(key)?.id === entry.id) pending.delete(key);
    try {
      const current = JSON.parse(localStorage.getItem(progressQueueKey + key) || 'null');
      if (current?.id === entry.id) localStorage.removeItem(progressQueueKey + key);
    } catch {}
  }

  readQueue();

  function rememberToken(value) {
    try {
      if (value) sessionStorage.setItem(progressTabKey, value);
      else sessionStorage.removeItem(progressTabKey);
    } catch {}
  }

  async function request(url, accessToken, payload) {
    const headers = { Accept: 'application/vnd.github+json' };
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
    if (payload) headers['Content-Type'] = 'application/json';
    const response = await fetch(url, {
      method: payload ? 'PUT' : 'GET',
      headers,
      body: payload ? JSON.stringify(payload) : undefined,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      const error = new Error('GitHub returned ' + response.status);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchSnapshot(accessToken = '') {
    const file = await request(progressEndpoint, accessToken);
    const value = JSON.parse(atob(file.content));
    if (value.schema !== 1 || !Number.isSafeInteger(value.revision) || value.revision < 0
      || !Array.isArray(value.complete) || value.complete.some(key => !allowedKeys.has(key))
      || !file.sha) throw new Error('Invalid completion file');
    return { sha: file.sha, revision: value.revision, updatedAt: value.updatedAt, complete: new Set(value.complete) };
  }

  function useSnapshot(fresh) {
    if (!snapshot || fresh.revision >= snapshot.revision) snapshot = fresh;
    readError = false;
  }

  async function refresh() {
    if (inFlightRead) return inFlightRead;
    reading = true;
    onChange();
    inFlightRead = (async () => {
      try { useSnapshot(await fetchSnapshot(token)); }
      catch { readError = true; }
      finally {
        reading = false;
        inFlightRead = null;
        onChange();
      }
    })();
    return inFlightRead;
  }

  function queueWrite(delay = 700) {
    clearTimeout(writeTimer);
    if (token && pending.size) writeTimer = setTimeout(flush, delay);
  }

  async function flush() {
    if (!token || !pending.size || writing) return;
    const accessToken = token;
    const batch = [...pending];
    writing = true;
    let wrote = false;
    ownerMessage = 'Publishing completion changes…';
    onChange();
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const current = await fetchSnapshot(accessToken);
        useSnapshot(current);
        const complete = new Set(current.complete);
        for (const [key,entry] of batch) {
          if (entry.checked) complete.add(key);
          else complete.delete(key);
        }
        const changed = complete.size !== current.complete.size || [...complete].some(key => !current.complete.has(key));
        if (changed) {
          const revision = current.revision + 1;
          const updatedAt = new Date().toISOString();
          const content = { schema: 1, revision, updatedAt, complete: [...complete].sort() };
          try {
            const result = await request(progressEndpoint, accessToken, {
              message: 'Update shared review completion',
              content: btoa(JSON.stringify(content) + '\n'),
              sha: current.sha,
              author: progressIdentity,
              committer: progressIdentity
            });
            useSnapshot({ sha: result.content.sha, revision, updatedAt, complete });
          } catch (error) {
            if ((error.status === 409 || error.status === 422) && attempt < 2) continue;
            throw error;
          }
        }
        for (const [key,entry] of batch) considerPublished(key, entry);
        wrote = true;
        ownerMessage = 'Completion is up to date.';
        break;
      }
    } catch (error) {
      if (error.status === 401 && token === accessToken) {
        token = '';
        rememberToken('');
        ownerMessage = 'GitHub no longer accepts this token. Reconnect to publish your saved changes.';
      } else if ([403,404].includes(error.status)) {
        ownerMessage = 'GitHub denied the update. Check repository access and Contents: Read and write.';
      } else {
        ownerMessage = 'Your changes are still saved in this browser. Retry to publish them.';
      }
    } finally {
      writing = false;
      onChange();
      if (wrote) queueWrite();
    }
  }

  async function connect(value, importKeys = []) {
    if (writing) return;
    if (!/^github_pat_[A-Za-z0-9_]+$/.test(value)) {
      ownerMessage = 'Enter a GitHub fine-grained token.';
      onChange();
      return;
    }
    ownerMessage = 'Connecting to GitHub…';
    onChange();
    try {
      const user = await request('https://api.github.com/user', value);
      if (user.id !== 122252536) {
        ownerMessage = 'Use a token from the site owner account.';
        return;
      }
      useSnapshot(await fetchSnapshot(value));
      token = value;
      rememberToken(value);
      readQueue();
      for (const key of importKeys) if (allowedKeys.has(key) && !pending.has(key) && !snapshot.complete.has(key)) addChange(key, true);
      ownerMessage = 'Owner connected for this tab.';
      queueWrite(0);
    } catch {
      rememberToken('');
      ownerMessage = 'Could not connect. Check the token and try again.';
    } finally { onChange(); }
  }

  function disconnect() {
    clearTimeout(writeTimer);
    token = '';
    rememberToken('');
    ownerMessage = pending.size ? 'Disconnected. Unpublished changes are saved in this browser.' : 'Disconnected.';
    onChange();
  }

  function mark(key, checked) {
    if (!token || !allowedKeys.has(key)) return false;
    addChange(key, checked);
    queueWrite();
    onChange();
    return true;
  }

  async function start() {
    let saved = '';
    try { saved = sessionStorage.getItem(progressTabKey) || ''; }
    catch {}
    if (saved) await connect(saved);
    if (!snapshot) await refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 90000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('online', () => { refresh(); queueWrite(0); });
  }

  return {
    start, refresh, connect, disconnect, mark, flush,
    ownerComplete: key => token ? (pending.get(key)?.checked ?? snapshot?.complete.has(key)) : undefined,
    sharedComplete: key => Boolean(snapshot?.complete.has(key)),
    get state() { return { snapshot, connected: Boolean(token), pending: pending.size, reading, writing, ownerMessage, readError }; }
  };
}
