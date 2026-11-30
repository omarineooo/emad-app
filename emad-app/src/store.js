import { useEffect, useReducer } from 'react'

const KEY = 'emad-data-v1'
export const EMPTY = {
  suppliers: [], tailors: [], fabrics: [], accessories: [],
  batches: [], customers: [], sales: [], expenses: [], audit: [],
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
export const today = () => new Date().toISOString().slice(0, 10)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

function log(state, action, coll, label) {
  const entry = { id: uid(), at: new Date().toISOString(), action, coll, label }
  return [entry, ...state.audit]
}

function reducer(state, a) {
  switch (a.type) {
    case 'save': {
      const exists = state[a.coll].some((x) => x.id === a.item.id)
      const list = exists
        ? state[a.coll].map((x) => (x.id === a.item.id ? a.item : x))
        : [...state[a.coll], a.item]
      return { ...state, [a.coll]: list, audit: log(state, exists ? 'تعديل' : 'إضافة', a.coll, a.label) }
    }
    case 'remove':
      return {
        ...state,
        [a.coll]: state[a.coll].filter((x) => x.id !== a.id),
        audit: log(state, 'حذف', a.coll, a.label),
      }
    case 'replace':
      return { ...EMPTY, ...a.data, audit: log({ audit: a.data.audit || [] }, 'استرجاع نسخة', 'all', '') }
    default:
      return state
  }
}

export function useStore() {
  const [data, dispatch] = useReducer(reducer, null, load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])
  return [data, dispatch]
}
