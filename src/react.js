/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// React bindings. They are thin on purpose: the library does the work, these start and stop it with the component.
import { createElement, useEffect, useRef, useState } from 'react';
import { toran, play, occasion as dress, today as todayList } from './index.js';
import { ornamentMap } from './ornaments.js';

const keyOf = (o) => { try { return JSON.stringify(o, (k, v) => (typeof v === 'function' || (v && v.nodeType) ? undefined : v instanceof Date ? v.toISOString() : v)); } catch { return ''; } };

// Dresses the whole page by date and returns the occasion that is on, or null.
export function useToran(options = {}) {
  const [occ, setOcc] = useState(null);
  const key = keyOf(options);
  useEffect(() => {
    const h = toran({ ...options, onChange: (o) => { setOcc(o); if (options.onChange) options.onChange(o); } });
    return () => h.stop(true);
  }, [key]);
  return occ;
}

function useLayer(start, key, wrap) {
  const ref = useRef(null);
  useEffect(() => {
    let h;
    try { h = start(wrap ? ref.current : undefined); } catch (err) { console.warn(err.message); }
    return () => { if (h) h.stop(true); };
  }, [key, wrap]);
  return ref;
}
const box = (ref, children, className, style) => createElement('div', { ref, className, style: { position: 'relative', ...style } }, children);

// <Toran /> dresses the page. <Toran>children</Toran> dresses only the box around its children.
export function Toran({ children, className, style, occasion, ...options }) {
  const wrap = children != null;
  const ref = useLayer((target) => (occasion ? dress(occasion, { ...options, target }) : toran({ ...options, target })), keyOf(options) + (occasion || ''), wrap);
  return wrap ? box(ref, children, className, style) : null;
}

// <ToranEffect name="snow" /> plays effects and trims whatever the date. name can be one name or a list.
export function ToranEffect({ children, className, style, name, ...options }) {
  const wrap = children != null;
  const ref = useLayer((target) => play(name, { ...options, target }), keyOf(options) + keyOf(name), wrap);
  return wrap ? box(ref, children, className, style) : null;
}

// One ornament as a real SVG element, so it can be styled and sized like any icon.
export function Ornament({ id, size = 32, colors, title, ...rest }) {
  const orn = ornamentMap.get(id);
  if (!orn) return null;
  const col = { ...orn.colors, ...colors };
  return createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 32 32', width: size, height: size, role: title ? 'img' : undefined, 'aria-label': title, 'aria-hidden': title ? undefined : true, ...rest },
    orn.layers.map(([slot, d, width, opacity, dash], i) => {
      const c = col[slot] || col.a;
      return width
        ? createElement('path', { key: i, d, fill: 'none', stroke: c, strokeWidth: width, strokeLinecap: dash ? 'butt' : 'round', strokeLinejoin: 'round', strokeDasharray: dash, opacity })
        : createElement('path', { key: i, d, fill: c, opacity });
    }));
}

// The occasions that are on today, for pages that want to show a greeting of their own.
export function useToday(options = {}) {
  const key = keyOf(options);
  const [list, setList] = useState([]);
  useEffect(() => { setList(todayList(options)); }, [key]);
  return list;
}
