/* One-time compatibility migration from the previous product name. */
(function (global) {
  'use strict';

  const LOCAL_KEYS = Object.freeze({
    tazinoSetupAccepted: 'tarjomanSetupAccepted',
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

  async function migrateLegacyLocalHistory(localStore, sessionStore) {
    if (!localStore?.get || !localStore?.remove || !sessionStore?.get || !sessionStore?.set) return;
    try {
      const [localData, sessionData] = await Promise.all([
        localStore.get(['tazinoHistory', 'tarjomanHistory']),
        sessionStore.get('tazinoHistory')
      ]);
      const hasLocalCurrent = Array.isArray(localData.tazinoHistory);
      const hasLocalLegacy = Array.isArray(localData.tarjomanHistory);
      if (!hasLocalCurrent && !hasLocalLegacy) return;

      const currentHistory = Array.isArray(sessionData.tazinoHistory)
        ? sessionData.tazinoHistory
        : [];
      const legacyHistory = [
        ...(hasLocalCurrent ? localData.tazinoHistory : []),
        ...(hasLocalLegacy ? localData.tarjomanHistory : [])
      ];

      // Chrome clears storage.session on extension reload/update and browser restart.
      // Older builds may have stored history in storage.local, which survives updates.
      // Keep current session entries first, then append older unique entries.
      const merged = [];
      const seen = new Set();
      for (const entry of [...currentHistory, ...legacyHistory]) {
        if (!entry || typeof entry !== 'object') continue;
        const identity = typeof entry.text === 'string'
          ? JSON.stringify([entry.target === 'en' ? 'en' : 'fa', entry.text])
          : (typeof entry.id === 'string' ? entry.id : '');
        if (!identity || seen.has(identity)) continue;
        seen.add(identity);
        merged.push(entry);
        if (merged.length >= 15) break;
      }

      // Remove the persistent copy only after the combined session write succeeds.
      await sessionStore.set({ tazinoHistory: merged });
      await localStore.remove(['tazinoHistory', 'tarjomanHistory']);
    } catch (error) {
      // Do not delete the persistent copy unless the session transfer completed.
      console.warn('Tazino history migration could not be completed.', error);
    }
  }

  let storagePromise;
  function migrateStorage() {
    if (!storagePromise) {
      storagePromise = (async () => {
        const localStore = global.chrome?.storage?.local;
        const sessionStore = global.chrome?.storage?.session;
        await migrateStore(localStore, LOCAL_KEYS);
        await migrateLegacyLocalHistory(localStore, sessionStore);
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

  global.TAZINO_MIGRATION = Object.freeze({ migrateStorage, migrateLocalCache });
})(globalThis);
