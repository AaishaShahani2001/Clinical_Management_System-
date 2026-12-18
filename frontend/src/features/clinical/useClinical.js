import { useContext } from 'react'
import { ClinicalContext } from './ClinicalContext.js'

export default function useClinical() {
  const context = useContext(ClinicalContext)
  if (!context) {
    throw new Error('useClinical must be used within ClinicalProvider')
  }
  return context
}
