'use client';

import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Flip } from 'gsap/Flip';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

/**
 * Registers GSAP plugins once in real browser environments (safely skipping jsdom without matchMedia).
 */
export function ensureGsapRegistered(): boolean {
  if (registered) return true;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, MotionPathPlugin);
  registered = true;
  return true;
}

export const EASE_REVEAL = 'expo.out';
export const EASE_TRANSITION = 'power3.inOut';
export const EASE_POP = 'back.out(1.6)';

export { gsap, useGSAP, ScrollTrigger, Flip, MotionPathPlugin };
