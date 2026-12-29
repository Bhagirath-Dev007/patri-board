import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'

gsap.registerPlugin(useGSAP, Flip)

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export { Flip, gsap, useGSAP }
