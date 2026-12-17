import { useSyncExternalStore } from 'react'
import { getDb, subscribe } from '../services/store.js'

/** Live view of the whole mock database. Any page using this re-renders when data changes. */
export default function useData() {
  return useSyncExternalStore(subscribe, getDb)
}
