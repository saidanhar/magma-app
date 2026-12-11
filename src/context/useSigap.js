import { createContext, useContext } from 'react'

export const SigapContext = createContext(null)

export function useSigap() {
  const ctx = useContext(SigapContext)
  if (!ctx) {
    throw new Error('useSigap must be used inside SigapProvider')
  }
  return ctx
}
