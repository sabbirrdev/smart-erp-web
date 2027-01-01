import { useSyncExternalStore } from 'react'
import { platformStore } from './platformStore'
export function usePlatform(){return useSyncExternalStore(platformStore.subscribe,platformStore.get,platformStore.get)}
