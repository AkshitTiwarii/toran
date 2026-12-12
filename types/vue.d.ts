import type { DefineComponent, Plugin, Ref } from 'vue';
import type { ToranOptions, OccasionToday } from './index';

export const Toran: DefineComponent<any, any, any>;
export const ToranEffect: DefineComponent<any, any, any>;
export const Ornament: DefineComponent<any, any, any>;
export function useToran(options?: ToranOptions): Ref<OccasionToday | null>;
declare const plugin: Plugin;
export default plugin;
