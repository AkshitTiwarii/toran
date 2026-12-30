/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// Vue 3 bindings: two components, one ornament component and a composable.
import { defineComponent, h, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { toran, play, occasion as dress } from './index.js';
import { ornament } from './ornaments.js';

function layer(start, props, slots, emit) {
  const el = ref(null);
  let handle = null;
  const stop = () => { if (handle) handle.stop(true); handle = null; };
  const begin = () => {
    stop();
    try { handle = start(slots.default ? el.value : undefined); } catch (err) { console.warn(err.message); }
  };
  onMounted(begin);
  onBeforeUnmount(stop);
  watch(() => JSON.stringify(props), begin);
  return () => (slots.default ? h('div', { ref: el, style: { position: 'relative' } }, slots.default()) : null);
}
const shared = { region: String, date: [String, Date], density: Number, speed: Number, wind: Number, tone: String, layer: String, kinds: [Array, String], exclude: Array, only: Array, occasions: Array, max: Number, hemisphere: String, zIndex: Number, trimScale: Number, interactive: { type: Boolean, default: true }, respectReducedMotion: { type: Boolean, default: true }, dismissible: [Boolean, String], greet: [Boolean, Number] };
const clean = (props) => Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined));

// <Toran /> dresses the page by date. With content in its slot it dresses only the box around that content.
export const Toran = defineComponent({
  name: 'Toran',
  props: { ...shared, occasion: String },
  emits: ['change'],
  setup(props, { slots, emit }) {
    return layer((target) => {
      const { occasion, ...o } = clean(props);
      const opts = { ...o, target, onChange: (occ) => emit('change', occ) };
      return occasion ? dress(occasion, opts) : toran(opts);
    }, props, slots, emit);
  },
});

// <ToranEffect name="snow" /> plays effects and trims whatever the date.
export const ToranEffect = defineComponent({
  name: 'ToranEffect',
  props: { ...shared, name: { type: [String, Array], required: true } },
  setup(props, { slots }) {
    return layer((target) => { const { name, ...o } = clean(props); return play(name, { ...o, target }); }, props, slots);
  },
});

// One ornament, drawn inline.
export const Ornament = defineComponent({
  name: 'Ornament',
  props: { id: { type: String, required: true }, size: { type: Number, default: 32 }, colors: Object, title: String },
  setup(props) { return () => h('span', { style: { display: 'inline-flex', lineHeight: 0 }, innerHTML: ornament(props.id, { size: props.size, colors: props.colors, title: props.title }) }); },
});

// Dresses the page from a setup function and gives back the occasion that is on.
export function useToran(options = {}) {
  const current = ref(null);
  let handle = null;
  onMounted(() => { handle = toran({ ...options, onChange: (occ) => { current.value = occ; } }); });
  onBeforeUnmount(() => { if (handle) handle.stop(true); });
  return current;
}

export default { install(app) { app.component('Toran', Toran); app.component('ToranEffect', ToranEffect); app.component('ToranOrnament', Ornament); } };
