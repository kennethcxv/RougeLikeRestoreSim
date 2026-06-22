import { defaultMeta, defaultSettings, recomputeCity, SAVE_VERSION, type MetaState } from './meta';

const KEY = 'rdc.save.v1';

/** Resilient storage: localStorage when available, else an in-memory shim. */
function getStore(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__rdc_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    /* fall through to memory */
  }
  const mem = new Map<string, string>();
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
  };
}

const store = getStore();

/** Deep-merge persisted data over defaults so new fields are always present. */
export function loadMeta(): MetaState {
  const base = defaultMeta();
  try {
    const raw = store.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Partial<MetaState>;
    const merged: MetaState = {
      ...base,
      ...data,
      version: SAVE_VERSION,
      settings: { ...defaultSettings(), ...(data.settings ?? {}) },
      unlocked: Array.isArray(data.unlocked) ? data.unlocked : base.unlocked,
      cityProgress: { ...base.cityProgress, ...(data.cityProgress ?? {}) },
    };
    recomputeCity(merged);
    return merged;
  } catch {
    return base;
  }
}

export function saveMeta(meta: MetaState): void {
  try {
    store.setItem(KEY, JSON.stringify(meta));
  } catch {
    /* ignore quota / disabled storage */
  }
}

export function clearSave(): void {
  try {
    store.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
