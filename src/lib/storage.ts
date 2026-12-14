import type { StateStorage } from 'zustand/middleware'

/** localStorage, das nie wirft (privater Modus, eingebettete Ansichten, voller Speicher). */
export const safeStorage: StateStorage = {
  getItem: (key) => {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key, value) => {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      /* egal – dann eben ohne Speichern */
    }
  },
  removeItem: (key) => {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* ignorieren */
    }
  },
}
