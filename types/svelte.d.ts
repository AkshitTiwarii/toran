import type { ToranOptions, LayerOptions, SceneItem } from './index';

interface ActionReturn<P> { update(param: P): void; destroy(): void }
type SeasonParam = (ToranOptions & { occasion?: string; page?: boolean }) | undefined;
type EffectParam = SceneItem | SceneItem[] | (LayerOptions & { name: SceneItem | SceneItem[]; page?: boolean });
export function season(node: HTMLElement, param?: SeasonParam): ActionReturn<SeasonParam>;
export function effect(node: HTMLElement, param: EffectParam): ActionReturn<EffectParam>;
export { ornament } from './index';
