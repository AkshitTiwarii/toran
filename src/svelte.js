/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// Svelte actions. They work in Svelte 3, 4 and 5 because an action is only a function.
//   <div use:season>            dresses the box by date
//   <div use:effect={'snow'}>   plays effects and trims whatever the date
import { toran, play, occasion as dress } from './index.js';

function action(start) {
  return (node, param) => {
    let handle = null;
    const begin = (p) => {
      if (handle) handle.stop(true);
      try { handle = start(node, p); } catch (err) { handle = null; console.warn(err.message); }
    };
    begin(param);
    return { update: begin, destroy() { if (handle) handle.stop(true); } };
  };
}

// use:season or use:season={{ region: 'in', occasion: 'diwali' }}. Add page: true to dress the whole page.
export const season = action((node, p = {}) => {
  const { occasion, page, ...o } = p;
  const opts = { ...o, target: page ? undefined : node };
  return occasion ? dress(occasion, opts) : toran(opts);
});

// use:effect={'snow'} or use:effect={{ name: ['snow', 'string-lights'], density: 0.6 }}.
export const effect = action((node, p) => {
  const { name, page, ...o } = typeof p === 'string' || Array.isArray(p) ? { name: p } : p || {};
  return play(name, { ...o, target: page ? undefined : node });
});

export { ornament } from './ornaments.js';
