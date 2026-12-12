import type { ReactNode, CSSProperties, SVGProps, ReactElement } from 'react';
import type { ToranOptions, LayerOptions, CalendarOptions, OccasionToday, SceneItem } from './index';

interface Box { children?: ReactNode; className?: string; style?: CSSProperties }
export function useToran(options?: ToranOptions): OccasionToday | null;
export function useToday(options?: CalendarOptions): OccasionToday[];
export function Toran(props: Omit<ToranOptions, 'target'> & Box & { occasion?: string }): ReactElement | null;
export function ToranEffect(props: Omit<LayerOptions, 'target'> & Box & { name: SceneItem | SceneItem[] }): ReactElement | null;
export function Ornament(props: { id: string; size?: number; colors?: Record<string, string>; title?: string } & Omit<SVGProps<SVGSVGElement>, 'id'>): ReactElement | null;
