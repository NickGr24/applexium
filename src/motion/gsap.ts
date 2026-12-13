/**
 * GSAP with ScrollTrigger registered, plus the site's one easing curve.
 * Import motion tools from here so the plugin is registered exactly once and
 * every tween can reach `easeOut` without a second import.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { easeOut } from './ease'

gsap.registerPlugin(ScrollTrigger)

export { easeOut, gsap, ScrollTrigger }
