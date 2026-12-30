[![npm](https://img.shields.io/npm/v/@akshittiwari/toran?style=flat-square)](https://www.npmjs.com/package/@akshittiwari/toran) [![Weekly downloads](https://img.shields.io/npm/dw/@akshittiwari/toran?style=flat-square)](https://www.npmjs.com/package/@akshittiwari/toran) [![Bundle size](https://img.shields.io/bundlephobia/minzip/@akshittiwari/toran?style=flat-square)](https://bundlephobia.com/package/@akshittiwari/toran) [![Direct dependencies](https://img.shields.io/badge/dependencies-0-238636?style=flat-square)](https://www.npmjs.com/package/@akshittiwari/toran?activeTab=dependencies) [![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/AkshitTiwarii/toran/blob/main/LICENSE) [![GitHub stars](https://img.shields.io/github/stars/AkshitTiwarii/toran?style=flat-square)](https://github.com/AkshitTiwarii/toran/stargazers)

# Toran

Decorate a page for the occasion on today’s calendar.

**[Try the live playground](https://toran.akshittiwari.cv)** · [Akshit Tiwari](https://akshittiwari.cv)

```sh
npm install @akshittiwari/toran
```

```js
import toran from '@akshittiwari/toran';
const decorations = toran();
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/AkshitTiwarii/toran/main/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/AkshitTiwarii/toran/main/assets/banner-light.svg" alt="Toran. Decorations that know the calendar." width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://toran.akshittiwari.cv"><b>Website</b></a>&nbsp;&nbsp;&middot;&nbsp;&nbsp;
  <a href="https://www.npmjs.com/package/@akshittiwari/toran"><b>npm</b></a>&nbsp;&nbsp;&middot;&nbsp;&nbsp;
  <a href="https://github.com/AkshitTiwarii/toran/issues"><b>Issues</b></a>&nbsp;&nbsp;&middot;&nbsp;&nbsp;
  <a href="https://github.com/sponsors/AkshitTiwarii"><b>Sponsor</b></a>
</p>

A toran is the garland of marigolds and mango leaves that hangs over a doorway in India on festival days. This library is the same idea for a website. You add one line, and the page puts up the right decoration on the right day and takes it down again afterwards.

```js
import toran from '@akshittiwari/toran';

toran();
```

That call reads the date and the visitor's region. On Diwali in India it lights lamps and fireworks. On 25 December it snows under a string of lights. On an ordinary Tuesday it does nothing at all.

## What is in the box

| | Count | Examples |
| --- | --- | --- |
| Effects | 128 | snow, monsoon rain, fireworks with twelve shell shapes, gulal clouds, kites, fireflies, aurora, a moon with tonight's real phase |
| Ornaments | 166 | diya, kandil, marigold, pumpkin, red lantern, dreidel, snowflakes, hearts, a rubber duck |
| Trims | 68 | string lights, a marigold toran, bunting, papel picado, icicles, a row of lamps, cobweb corners |
| Occasions | 91 | Diwali, Holi, Eid, Christmas, Lunar New Year, Hanukkah, Halloween, Onam, Pride Month, Pi Day |

Everything is drawn in code. There are no image files, no fonts and no dependencies.

## Install

```sh
npm install @akshittiwari/toran
```

Or load it from a CDN. This build also registers the web components.

```html
<script src="https://cdn.jsdelivr.net/npm/@akshittiwari/toran/dist/toran.min.js"></script>
<script>toran()</script>
```

## Use it

### Follow the calendar

```js
const season = toran({
  region: 'in',        // a country code, 'world', 'all', or 'auto' (the default)
  kinds: ['festival', 'day'], // add 'fun' and 'season' if you want them
  density: 1,          // 0.5 is sparse, 2 is a lot
  dismissible: true,   // shows a small "Hide decorations" button and remembers the choice
  greet: true,         // shows "Happy Diwali" for a few seconds
  onChange(occasion) { console.log(occasion?.name); },
});

season.occasion;  // the occasion on the page, or null
season.pause();
season.resume();
season.stop();    // lets what is falling finish, then removes everything
```

A tab that stays open past midnight checks the calendar again by itself.

### Play something whatever the date

```js
toran.play('snow');
toran.play(['fireworks', 'string-lights']);
toran.play([['confetti', { count: 200 }], 'bunting'], { target: '#hero', density: 0.6 });
toran.occasion('holi');
```

Names can be effects or trims, and you can mix them in one list. A `[name, changes]` pair lets you alter an effect without writing a new one.

### Ask the calendar

```js
toran.today({ region: 'in' });        // what is on today, most important first
toran.upcoming(5, { region: 'in' });  // the next five, with daysAway
toran.when('diwali', 2027);           // { start, day, end } as Dates
toran.dates('eid-al-fitr', 2033);     // two entries, because Eid falls twice that year
```

The calendar works without a browser, so you can use it on a server or in a build script.

```js
import { today, when } from '@akshittiwari/toran/calendar';
```

### Add an occasion of your own

```js
toran.define({
  id: 'launch-day',
  name: 'Launch day',
  rule: '0907',                 // 7 September every year
  fx: ['confetti'],
  trims: ['bunting'],
  greeting: 'We are live',
});
```

Rules can be a fixed day (`'1225'`), a weekday in a month (`'nth:11:4:4'` is the fourth Thursday of November), the last weekday of a month (`'last:3:6'`), Easter with an offset (`'easter-2'`), or a festival table (`'table:diwali'`). Use `lead` and `tail` to keep the decoration up for some days before and after.

### Ornaments and trims as plain SVG

```js
toran.ornament('diya', { size: 48 });                  // an SVG string
toran.trim('string-lights', { width: 1200, tone: 'dark' }); // { svg, height, edge }
```

Trims move with CSS only. If you render one on a server, include `toran.css` once on the page.

## Frameworks

```jsx
// React
import { Toran, ToranEffect, Ornament, useToran } from '@akshittiwari/toran/react';

<Toran region="in" />                         // the whole page, by date
<ToranEffect name="snow"><Hero /></ToranEffect> // only the box around its children
<Ornament id="marigold" size={40} />
```

```vue
<!-- Vue 3 -->
<script setup>
import { Toran, ToranEffect } from '@akshittiwari/toran/vue';
</script>
<template>
  <Toran region="in" @change="(o) => (occasion = o)" />
</template>
```

```svelte
<!-- Svelte -->
<script>
  import { season, effect } from '@akshittiwari/toran/svelte';
</script>
<section use:season={{ region: 'in' }}>...</section>
<section use:effect={'fireflies'}>...</section>
```

```html
<!-- Web components -->
<script type="module">import '@akshittiwari/toran/element';</script>
<toran-season page region="in"></toran-season>
<toran-effect name="snow string-lights"><div class="card">...</div></toran-effect>
```

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `region` | `'auto'` | A country code such as `'in'` or `'us'`, `'world'` for worldwide occasions only, or `'all'`. Auto reads the time zone first and the browser language second. |
| `date` | today | A `Date` or `'YYYY-MM-DD'`. Handy for testing what a day will look like. |
| `kinds` | `['festival', 'day']` | Which kinds of occasion may appear. The others are `'fun'` and `'season'`, or pass `'all'`. |
| `occasions` | none | Occasions to include whatever their kind or region. |
| `exclude` | none | Occasions to leave out. |
| `only` | none | Use these occasions and nothing else. |
| `max` | `1` | How many occasions may share the page when two fall together. |
| `target` | the page | An element or a selector. The decoration stays inside it. |
| `layer` | `'front'` | `'back'` draws behind the content of the target. |
| `tone` | `'auto'` | `'light'` or `'dark'`. Auto reads the background colour, so snow is white on a dark page and blue grey on a pale one. |
| `density`, `speed`, `wind` | `1`, `1`, `0` | How much there is, how fast it moves and how hard it blows sideways. |
| `interactive` | `true` | Hanging pieces swing when the pointer passes, and pointer effects follow it. |
| `respectReducedMotion` | `true` | Visitors who ask for less motion get the trims without movement and no falling effects. |
| `dismissible` | `false` | Shows a button that hides the decorations. A string sets its label. |
| `greet` | `false` | Shows the greeting of the occasion for a few seconds. |
| `hemisphere` | from region | `'south'` swaps the seasons by six months. |
| `zIndex`, `trimScale`, `maxDpr` | sensible | Fine tuning. |

## The command line

```sh
npx @akshittiwari/toran today --region in
npx @akshittiwari/toran next 10 --region in
npx @akshittiwari/toran when diwali 2027
npx @akshittiwari/toran year 2027 --region in
npx @akshittiwari/toran ics 2027 --region in > festivals.ics
npx @akshittiwari/toran ornament diya --size 128 > diya.svg
npx @akshittiwari/toran trim toran --width 1600 > toran.svg
npx @akshittiwari/toran list effects
```

## Good manners

- The layer never takes clicks. Every piece is hidden from screen readers.
- Animation stops when the tab is hidden or the decorated box scrolls out of view.
- On a slow device Toran draws fewer particles instead of dropping frames.
- A stop is gentle. What is in the air finishes falling or fades, and then the layer is removed.
- Nothing is fetched and nothing is stored, except the visitor's choice to hide decorations when you turn `dismissible` on.

## How the dates are worked out

Fixed days and weekday rules are computed. Easter is computed for both the Western and the Orthodox churches. Festivals that follow the moon come from tables for 2024 to 2040. Chinese, Islamic, Hebrew and Persian dates are built with the calendars inside `Intl`. Hindu dates are worked out from the positions of the sun and the moon, and then checked against published calendars. Outside those years `toran.when()` returns `null` for a table festival and the page simply stays undecorated.

Two honest limits are worth knowing. Islamic dates follow the Umm al-Qura calendar, and a local moon sighting can differ by a day, so Ramadan and the Eids stay on the page for an extra day or two. Hindu festival dates follow the calendars used in most of India, and a few regions keep some festivals a day apart.

## Size

The full build is about 53 kB gzipped, and that includes every ornament, effect, trim and the calendar. The calendar alone is about 13 kB gzipped.

## Develop

```sh
npm test          # date rules, the registry and every effect run without a browser
npm run build     # writes dist/ for CDN users
npm run tables    # rebuilds the festival tables
```

## Support

If Toran dresses up your site for a festival, you can support the work by [sponsoring me on GitHub](https://github.com/sponsors/AkshitTiwarii). A star on this repository also helps other people find it, and bug reports and ideas are welcome in the [issues](https://github.com/AkshitTiwarii/toran/issues).

## Licence

MIT. Made by [Akshit Tiwari](https://akshittiwari.cv). If you like hand-drawn stickers, [Doodlekit](https://www.npmjs.com/package/@akshittiwari/doodlekit) is the sister project.

## More Open-Source Libraries by Akshit Tiwari

[Pocket Worlds](https://pocketworld.akshittiwari.cv) · [Presence](https://presence.akshittiwari.cv) · [Blinkkin](https://blinkkin.akshittiwari.cv) · [Doodlekit](https://doodlekit.akshittiwari.cv)  
[Chartcoal](https://chartcoal.akshittiwari.cv) · [Decoupage](https://decoupage.akshittiwari.cv) · [Holofoil](https://holofoil.akshittiwari.cv) · [Keyart](https://keyart.akshittiwari.cv)  
[Lunetta](https://lunetta.akshittiwari.cv) · [Partenza](https://partenza.akshittiwari.cv) · [Penned](https://penned.akshittiwari.cv)

[Explore the collection](https://akshittiwari.cv) · If this saved you time, drop a [⭐ on GitHub](https://github.com/AkshitTiwarii/toran) or follow [@akshittiwarii](https://x.com/akshittiwarii).

[Canonical documentation](https://akshittiwari.cv/libraries/toran) · [Community showcase](https://akshittiwari.cv/showcase)

## Attribution (Optional)

Visible credit is off by default. No backlink is required. Keep the MIT notice when redistributing code.

Import the helper only if needed. Give the host `position: relative` and enough room in the lower right.

```js
import { createCredit } from '@akshittiwari/toran/credit'
const credit = createCredit({ showCredit: true })
if (credit) host.append(credit)
// On unmount
credit?.remove()
```

## Colophon / Credit Snippet

```md
Built with [Toran](https://akshittiwari.cv/libraries/toran)
```

```html
Built with <a href="https://akshittiwari.cv/libraries/toran">Toran</a>
```
