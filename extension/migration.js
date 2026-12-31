/* One-time compatibility migration from the previous product name. */
(function (global) {
  'use strict';

  const LOCAL_KEYS = Object.freeze({
    tazinoPanelReadingScale: 'tarjomanPanelReadingScale'
  });

  async function migrateStore(store, mapping) {
    if (!store?.get || !store?.set || !store?.remove) return;
    try {
      const pairs = Object.entries(mapping);
      const data = await store.get(pairs.flatMap(([next, previous]) => [next, previous]));
      const additions = {};
      const removals = [];
      for (const [next, previous] of pairs) {
        if (!Object.prototype.hasOwnProperty.call(data, previous)) continue;
        if (!Object.prototype.hasOwnProperty.call(data, next)) additions[next] = data[previous];
        removals.push(previous);
      }
      if (Object.keys(additions).length) await store.set(additions);
      if (removals.length) await store.remove([...new Set(removals)]);
    } catch (error) {
      // Keep old values if migration fails; a later extension context can retry.
      console.warn('Tazino preference migration could not be completed.', error);
    }
  }

  const HISTORY_KEY = 'tazinoHistory';
  const HISTORY_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

  function historyBudgetBytes(store) {
    const quota = Number(store?.QUOTA_BYTES);
    const total = Number.isFinite(quota) && quota > 0 ? quota : 5 * 1024 * 1024;
    return Math.floor(total * 0.8);
  }

  function isRecentHistoryEntry(entry, now = Date.now()) {
    const timestamp = Number(entry?.ts);
    return Number.isFinite(timestamp) && timestamp > 0 &&
      timestamp >= now - HISTORY_RETENTION_MS &&
      timestamp <= now + 5 * 60 * 1000;
  }

  function normalizeHistoryEntry(item, index) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        typeof item.text !== 'string' || !item.text.trim() ||
        typeof item.translation !== 'string' || !item.translation.trim()) return null;
    return {
      id: typeof item.id === 'string' && item.id ? item.id : `legacy-${Number(item.ts) || 0}-${index}`,
      text: item.text,
      target: item.target === 'en' ? 'en' : 'fa',
      translation: item.translation,
      ts: Number(item.ts) || 0
    };
  }

  function fitHistoryToBudget(entries, store) {
    const kept = [];
    const limitBytes = historyBudgetBytes(store);
    let usedBytes = 2;
    for (const entry of entries) {
      const entryBytes = JSON.stringify(entry).length * 2 + (kept.length ? 1 : 0);
      if (usedBytes + entryBytes > limitBytes) continue;
      kept.push(entry);
      usedBytes += entryBytes;
    }
    return kept;
  }

  async function migrateHistoryToLocal(localStore, sessionStore) {
    if (!localStore?.get || !localStore?.set) return;
    try {
      const [localData, sessionData] = await Promise.all([
        localStore.get(['tazinoHistory', 'tarjomanHistory']),
        sessionStore?.get ? sessionStore.get(HISTORY_KEY) : Promise.resolve({})
      ]);
      const candidates = [
        ...(Array.isArray(sessionData?.[HISTORY_KEY]) ? sessionData[HISTORY_KEY] : []),
        ...(Array.isArray(localData?.[HISTORY_KEY]) ? localData[HISTORY_KEY] : []),
        ...(Array.isArray(localData?.tarjomanHistory) ? localData.tarjomanHistory : [])
      ];
      const seen = new Set();
      const now = Date.now();
      const newestFirst = candidates.map(normalizeHistoryEntry).filter(Boolean)
        .filter(entry => isRecentHistoryEntry(entry, now))
        .sort((a, b) => b.ts - a.ts);
      const normalized = newestFirst.filter(entry => {
        const identity = JSON.stringify([entry.target, entry.text]);
        if (seen.has(identity)) return false;
        seen.add(identity);
        return true;
      });
      const merged = fitHistoryToBudget(normalized, localStore);
      const stored = Array.isArray(localData?.[HISTORY_KEY]) ? localData[HISTORY_KEY] : [];
      if (JSON.stringify(stored) !== JSON.stringify(merged)) {
        await localStore.set({ [HISTORY_KEY]: merged });
      }

      // Remove old copies only after the persistent replacement has succeeded.
      if (Array.isArray(localData?.tarjomanHistory)) await localStore.remove(['tarjomanHistory']);
      if (sessionStore?.remove && Array.isArray(sessionData?.[HISTORY_KEY])) {
        await sessionStore.remove(HISTORY_KEY);
      }
    } catch (error) {
      // Preserve source copies if the persistent migration cannot be completed.
      console.warn('Tazino history migration could not be completed.', error);
    }
  }

  let preferencesPromise;
  function migrateLocalPreferences() {
    if (!preferencesPromise) {
      preferencesPromise = migrateStore(global.chrome?.storage?.local, LOCAL_KEYS);
    }
    return preferencesPromise;
  }

  let storagePromise;
  function migrateStorage() {
    if (!storagePromise) {
      storagePromise = (async () => {
        const localStore = global.chrome?.storage?.local;
        const sessionStore = global.chrome?.storage?.session;
        await migrateLocalPreferences();
        await migrateHistoryToLocal(localStore, sessionStore);
      })();
    }
    return storagePromise;
  }

  function migrateLocalCache() {
    try {
      const pairs = [
        ['tazinoUiLang', 'tarjomanUiLang'],
        ['tazinoReadingScale', 'tarjomanReadingScale']
      ];
      for (const [next, previous] of pairs) {
        const oldValue = global.localStorage.getItem(previous);
        if (oldValue === null) continue;
        if (global.localStorage.getItem(next) === null) global.localStorage.setItem(next, oldValue);
        global.localStorage.removeItem(previous);
      }
    } catch {
      // Some browser contexts restrict localStorage; Chrome storage remains authoritative.
    }
  }

  global.TAZINO_MIGRATION = Object.freeze({ migrateStorage, migrateLocalPreferences, migrateLocalCache });
})(globalThis);
