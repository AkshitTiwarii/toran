import type { Handle, Occasion } from './index';

export class ToranSeason extends HTMLElement { handle: Handle | null; readonly occasion: Occasion | null; stop(now?: boolean): void }
export class ToranEffect extends HTMLElement { handle: Handle | null; stop(now?: boolean): void }
export function register(): void;
declare global {
  interface HTMLElementTagNameMap { 'toran-season': ToranSeason; 'toran-effect': ToranEffect }
}
