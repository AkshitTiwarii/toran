// Types for Toran.

export type Tone = 'light' | 'dark';
export type Kind = 'festival' | 'day' | 'fun' | 'season';
/** A country code such as "in" or "us", "world" for the worldwide calendar only, or "all" for everything. */
export type Region = 'auto' | 'world' | 'all' | (string & {});

export interface EffectDef {
  id?: string;
  name?: string;
  group?: string;
  kind: 'flow' | 'fireworks' | 'emit' | 'pointer' | 'sky';
  /** Changes that apply on a pale page. */
  light?: Record<string, unknown>;
  [key: string]: unknown;
}
/** A name, a name with changes, or a whole effect. Names may be effects or trims. */
export type SceneItem = string | [name: string, changes: Record<string, unknown>] | EffectDef;

export interface Occasion {
  id: string;
  name: string;
  /** The date rule, for example "1225", "nth:11:4:4", "easter+1" or "table:diwali". */
  rule: string;
  kind: Kind;
  regions: string[];
  /** The ornament that stands for the occasion. */
  icon: string;
  fx: SceneItem[];
  trims: string[];
  palette: string[];
  greeting: string;
  about: string;
  priority: number;
  /** Days on the page before the main day. */
  lead?: number;
  /** Days on the page after the main day. */
  tail?: number;
  /** A rule for the last day, used by months and seasons. */
  until?: string;
  /** Moves by six months south of the equator. */
  flip?: boolean;
}
export interface OccasionToday extends Occasion {
  start: Date;
  day: Date;
  end: Date;
  /** Days until the main day. Negative once it has passed. */
  daysAway: number;
  active: boolean;
}
export interface Span { start: Date; day: Date; end: Date }

export interface CalendarOptions {
  /** Defaults to "auto", which reads the visitor's time zone and language. */
  region?: Region;
  /** A Date or "YYYY-MM-DD". Defaults to today. */
  date?: Date | string;
  /** Defaults to ["festival", "day"]. */
  kinds?: Kind[] | 'all';
  /** Occasions to add whatever their kind or region. */
  occasions?: string[];
  /** Occasions to leave out. */
  exclude?: string[];
  /** Use only these occasions. */
  only?: string[];
  hemisphere?: 'north' | 'south';
}
export interface LayerOptions {
  /** An element or a selector. Leave it out to cover the page. */
  target?: Element | string;
  density?: number;
  speed?: number;
  wind?: number;
  /** Defaults to "auto", which reads the background colour. */
  tone?: Tone | 'auto';
  /** "back" puts the layer behind the content. */
  layer?: 'front' | 'back';
  zIndex?: number;
  trimScale?: number;
  maxDpr?: number;
  /** Colours by slot for trims, for example { a: "#f5b942" }. */
  colors?: Record<string, string>;
  /** Defaults to true. Set false to stop the pointer from moving things. */
  interactive?: boolean;
  /** Defaults to true. People who ask for reduced motion get the trims without movement and no falling effects. */
  respectReducedMotion?: boolean;
  onStop?: () => void;
}
export interface ToranOptions extends CalendarOptions, LayerOptions {
  /** How many occasions may share the page. Defaults to 1. */
  max?: number;
  /** Shows a small button that hides the decorations. A string sets its label. */
  dismissible?: boolean | string;
  /** Shows the greeting for a few seconds. A number sets how many. */
  greet?: boolean | number;
  onChange?: (occasion: OccasionToday | null, handle: Handle) => void;
}
export interface Handle {
  readonly occasion: Occasion | null;
  readonly occasions: Occasion[];
  readonly active: boolean;
  readonly element: HTMLElement | null;
  readonly tone: Tone | null;
  /** Lets what is on screen finish, then removes it. Pass true to remove it at once. */
  stop(now?: boolean): void;
  pause(): void;
  resume(): void;
  set(change: Partial<ToranOptions>): Handle;
  refresh?(): Handle;
}
export interface Named { id: string; name: string; group: string }
export interface OrnamentDef extends Named { colors: Record<string, string>; layers: unknown[] }
export interface Trim { edge: 'top' | 'bottom'; width: number; height: number; svg: string }

export function play(what: SceneItem | SceneItem[], options?: LayerOptions): Handle;
export function occasion(id: string, options?: LayerOptions & { greet?: boolean | number }): Handle;
export function stop(now?: boolean): void;
export function today(options?: CalendarOptions): OccasionToday[];
export function upcoming(count?: number, options?: CalendarOptions): OccasionToday[];
export function when(id: string, year?: number, options?: CalendarOptions): Span | null;
export function dates(id: string, year?: number, options?: CalendarOptions): Span[];
export function define(occasion: Partial<Occasion> & { id: string; rule: string }): Occasion;
export function undefine(id: string): boolean;
export function place(options?: CalendarOptions): { region: string; south: boolean; day: number };
export function findOccasion(id: string): Occasion | null;
export function ornament(id: string, options?: { size?: number; colors?: Record<string, string>; title?: string }): string;
export function trimSVG(id: string, options?: { width?: number; tone?: Tone; scale?: number; colors?: Record<string, string>; seed?: number }): Trim;
export function moonPhase(date?: Date): { age: number; fraction: number; lit: number; waxing: boolean; name: string };
export function toneOf(element: Element): Tone;
export const TRIM_CSS: string;
export const EFFECTS: (EffectDef & Named)[];
export const ORNAMENTS: OrnamentDef[];
export const TRIMS: Named[];
export const OCCASIONS: Occasion[];
export const SHELL_TYPES: string[];
export const version: string;

export interface Toran {
  (options?: ToranOptions): Handle;
  version: string;
  play: typeof play;
  occasion: typeof occasion;
  stop: typeof stop;
  today: typeof today;
  upcoming: typeof upcoming;
  when: typeof when;
  dates: typeof dates;
  define: typeof define;
  undefine: typeof undefine;
  place: typeof place;
  ornament: typeof ornament;
  trim: typeof trimSVG;
  css: string;
  moonPhase: typeof moonPhase;
  toneOf: typeof toneOf;
  effects: (EffectDef & Named)[];
  ornaments: OrnamentDef[];
  trims: Named[];
  occasions: Occasion[];
  shells: string[];
}
/** Decorate a page for the occasion on today’s calendar.
 * @see https://akshittiwari.cv
 * @author Akshit Tiwari
 */
export const toran: Toran;
export default toran;
