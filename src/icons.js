/**
 * 屏幕里的十二件小东西。每一件都是手写的原创 SVG，
 * 像贴在发光玻璃上的珐琅徽章：深墨描边，奶油色填充。
 */
const wrap = (inner) =>
  `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke="#163730" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const ICONS = Object.freeze({
  sun: wrap(`
    <circle cx="60" cy="58" r="42" fill="none" stroke="#fff4d0" stroke-width="2" stroke-dasharray="2 8" opacity=".62"/>
    <g fill="none" stroke="#fff4d0" stroke-width="4" stroke-linecap="round">
      <path d="M60 4v13M60 99v15M6 58h14M100 58h14M22 20l9 9M89 87l10 9M98 20l-9 9M31 87l-9 9"/>
    </g>
    <circle cx="60" cy="58" r="27" fill="#fff6d8" stroke="#163730" stroke-width="3.2"/>
    <circle cx="51" cy="53" r="2.6" fill="#163730" stroke="none"/>
    <circle cx="69" cy="53" r="2.6" fill="#163730" stroke="none"/>
    <path d="M52 65c4 6 12 6 16 0" fill="none" stroke="#163730" stroke-width="3"/>
    <circle cx="42" cy="62" r="4" fill="#ffb562" opacity=".7" stroke="none"/>
    <circle cx="78" cy="62" r="4" fill="#ffb562" opacity=".7" stroke="none"/>
    <path d="M92 19l2.6 7.4 7.4 2.6-7.4 2.6L92 39l-2.6-7.4L82 29l7.4-2.6Z" fill="#fff6d8" stroke="none"/>
  `),
  forest: wrap(`
    <path d="M10 105h100" fill="none" stroke="#fff2cf" stroke-width="2.4" opacity=".55"/>
    <path d="M36 104V58" fill="none"/>
    <path d="M36 14 12 56h48L36 14Z" fill="#dcf7d3"/>
    <path d="M36 37 20 72h32L36 37Z" fill="#fff2cf"/>
    <path d="M78 45 54 82h48L78 45Z" fill="#f0ffd9"/>
    <path d="M78 12 60 42h36L78 12Z" fill="#fff7df"/>
    <path d="M78 104V78" fill="none"/>
    <g fill="#163730" stroke="none">
      <path d="M30 72c2 5 8 5 10 0Z"/><path d="M75 83c2 5 8 5 10 0Z"/>
      <circle cx="44" cy="38" r="2"/><circle cx="81" cy="33" r="2"/>
    </g>
    <g fill="#fff6d8" stroke="none"><circle cx="101" cy="21" r="3"/><circle cx="17" cy="29" r="2"/><circle cx="103" cy="93" r="2"/></g>
    <path d="M16 80c6-9 12-11 20-13M47 82c2-7 8-11 13-13" fill="none" stroke="#fff4d0" stroke-width="2" opacity=".5"/>
  `),
  metal: wrap(`
    <path d="M60 104C47 96 16 74 16 47c0-10 7-17 17-17 11 0 21 8 27 17 6-9 16-17 27-17 10 0 17 7 17 17 0 27-31 49-44 57Z" fill="#fff5df"/>
    <circle cx="60" cy="58" r="17" fill="#ffd1c0" stroke-width="2.8"/>
    <circle cx="60" cy="58" r="7" fill="#fff5df" stroke-width="2.4"/>
    <circle cx="60" cy="58" r="3" fill="#163730" stroke="none"/>
    <path d="M60 41v-8M60 83v-8M43 58h-8M85 58h-8M48 46l-6-6M72 46l6-6M48 70l-6 6M72 70l6 6" fill="none" stroke-width="2.8"/>
    <path d="M30 22l9 8M90 22l-9 8" fill="none" stroke="#fff4d0" stroke-width="3"/>
  `),
  ladder: wrap(`
    <path d="M8 105h104" fill="none" stroke="#fff4d0" stroke-width="2.4" opacity=".65"/>
    <path d="M16 102h33V86h18V68h18V50h18v52Z" fill="#fff5dc"/>
    <path d="M49 102V86M67 86V68M85 68V50" fill="none" stroke="#163730" stroke-width="2.4" opacity=".5"/>
    <path d="M50 13l3 12 12 3-12 3-3 12-3-12-12-3 12-3Z" fill="#fff7d2" stroke-width="2.5"/>
    <path d="M91 17l2.2 6.8 6.8 2.2-6.8 2.2L91 35l-2.2-6.8L82 26l6.8-2.2Z" fill="#fff7d2" stroke-width="2"/>
    <path d="M20 31h20M20 39h12" fill="none" stroke="#fff4d0" stroke-width="2.4" opacity=".65"/>
  `),
  dew: wrap(`
    <path d="M60 12C47 33 29 51 29 72a31 31 0 0 0 62 0C91 51 73 33 60 12Z" fill="#f0ffff"/>
    <path d="M45 68c1 9 6 15 15 19" fill="none" stroke="#81d6e8" stroke-width="4.5"/>
    <circle cx="47" cy="69" r="3.5" fill="#fff8d5" stroke="none"/>
    <path d="M15 97c11 8 24 8 35 0s24-8 35 0 20 7 26 3" fill="none" stroke="#f5ffff" stroke-width="2.6" opacity=".8"/>
    <circle cx="90" cy="29" r="5" fill="#fff3c8" stroke-width="2.2"/>
    <circle cx="24" cy="41" r="3" fill="#fff3c8" stroke="none"/>
  `),
  door: wrap(`
    <path d="M26 104V45c0-21 14-34 34-34s34 13 34 34v59Z" fill="#fff6e1"/>
    <path d="M41 104V52c0-15 8-25 19-25s19 10 19 25v52Z" fill="#ffe5a0" stroke-width="2.6"/>
    <circle cx="71" cy="77" r="3.1" fill="#163730" stroke="none"/>
    <path d="M8 105h104" fill="none" stroke="#fff4d8" stroke-width="2.5" opacity=".55"/>
    <path d="M60 43l2.7 8.3h8.7l-7 5.1 2.7 8.3-7.1-5.2-7.1 5.2 2.7-8.3-7-5.1h8.7Z" fill="#fff9ec" stroke="none"/>
    <path d="M94 18l1.8 5.2L101 25l-5.2 1.8L94 32l-1.8-5.2L87 25l5.2-1.8Z" fill="#fff3c8" stroke="none"/>
    <path d="M18 17l1.5 4.5L24 23l-4.5 1.5L18 29l-1.5-4.5L12 23l4.5-1.5Z" fill="#fff3c8" stroke="none"/>
  `),
  pen: wrap(`
    <g transform="rotate(-26 60 55)">
      <path d="M51 16h18v46l-9 29-9-29Z" fill="#fff5df"/>
      <path d="M51 16h18v15H51Z" fill="#163730"/>
      <path d="M51 32h18" fill="none" stroke="#ffd479" stroke-width="2.5"/>
      <path d="M60 62v29M52 72h16" fill="none" stroke-width="2.4"/>
      <circle cx="60" cy="48" r="4" fill="#ffd479" stroke="none"/>
    </g>
    <path d="M14 94c16 13 35 12 48 0s21-20 31-14 3 20-8 20-12-12-2-22" fill="none" stroke="#fff6d8" stroke-width="4"/>
    <path d="M82 87c6 1 12 2 20 1-4 8-11 12-19 10" fill="#fff6d8" stroke="none"/>
  `),
  ember: wrap(`
    <g transform="rotate(8 58 55)">
      <path d="M18 22 60 8l36 22-9 62-45 12Z" fill="#fff5dc"/>
      <path d="M60 8v37l36 8M60 45 42 104M24 41l36 4 36-8" fill="none" stroke-width="2.4" opacity=".65"/>
    </g>
    <circle cx="51" cy="49" r="16" fill="#ffb64a" stroke-width="3"/>
    <path d="M51 41v16M43 49h16" fill="none" stroke="#fff6d8" stroke-width="2.4"/>
    <g fill="#fff1c9" stroke="none"><circle cx="95" cy="31" r="3"/><circle cx="24" cy="95" r="2.5"/><circle cx="101" cy="94" r="2"/></g>
    <path d="M91 57l1.6 5.4L98 64l-5.4 1.6L91 71l-1.6-5.4L84 64l5.4-1.6Z" fill="#fff1c9" stroke="none"/>
  `),
  river: wrap(`
    <path d="M7 33c22-15 46-9 55 5 10 15 3 28-11 36-18 10-16 25 5 31 21 6 41-4 57-16" fill="none" stroke="#163730" stroke-width="16" stroke-linecap="round" opacity=".85"/>
    <path d="M7 33c22-15 46-9 55 5 10 15 3 28-11 36-18 10-16 25 5 31 21 6 41-4 57-16" fill="none" stroke="#e8fdff" stroke-width="8" stroke-linecap="round"/>
    <path d="M23 30c13-4 26-1 33 5" fill="none" stroke="#8fdcef" stroke-width="2.4"/>
    <circle cx="84" cy="26" r="12" fill="#fff5cf" stroke-width="2.6"/>
    <path d="M90 17a12 12 0 0 1-10 18 10 10 0 0 0 10-18Z" fill="#163730" stroke="none" opacity=".78"/>
    <path d="M38 82c8 0 16 4 24 10" fill="none" stroke="#fff0c5" stroke-width="2.6" stroke-dasharray="2 6"/>
    <g fill="#fff7d6" stroke="none"><circle cx="99" cy="72" r="2.6"/><circle cx="14" cy="65" r="2"/></g>
  `),
  cloud: wrap(`
    <path d="M31 75c-19 0-24-21-9-31 5-18 25-22 38-11 12-19 42-13 46 11 18 0 25 23 10 31Z" fill="#fffaf0"/>
    <g fill="#fff6d5" stroke-width="2">
      <path d="M37 90c-4 6-2 10 2 10s6-4 2-10Z"/>
      <path d="M58 95c-4 8-2 13 3 13s7-5 3-13Z"/>
      <circle cx="83" cy="95" r="4"/>
      <path d="M87 88l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2Z"/>
    </g>
    <path d="M35 50c8-10 24-12 33-1" fill="none" stroke="#163730" stroke-width="2.6" opacity=".45"/>
    <circle cx="96" cy="57" r="2.3" fill="#fff3c8" stroke="none"/>
  `),
  mirror: wrap(`
    <ellipse cx="60" cy="47" rx="32" ry="39" fill="#fff7e2"/>
    <ellipse cx="60" cy="47" rx="22" ry="29" fill="#ffd5e3" stroke-width="2.4"/>
    <path d="M60 86v14" fill="none" stroke-width="5"/>
    <path d="M43 103h34" fill="none" stroke-width="5"/>
    <path d="M45 50c7-9 23-9 30 0-7 9-23 9-30 0Z" fill="none" stroke-width="2.8"/>
    <path d="M50 50c5 3 15 3 20 0" fill="none" stroke-width="2.8"/>
    <path d="M91 17l2.2 6.3 6.3 2.2-6.3 2.2L91 34l-2.2-6.3L82.5 25.5l6.3-2.2Z" fill="#fff7d0" stroke="none"/>
    <path d="M35 26c4-4 8-5 12-4" fill="none" stroke="#fff7d0" stroke-width="2.2" opacity=".7"/>
  `),
  goodnight: wrap(`
    <path d="M28 46h50v31c0 14-11 25-25 25S28 91 28 77Z" fill="#fff4dc"/>
    <path d="M78 56h7c11 0 16 7 14 16-2 8-10 12-21 10" fill="none" stroke-width="5"/>
    <ellipse cx="53" cy="47" rx="26" ry="7" fill="#ffd78a"/>
    <path d="M42 29c-7-8 8-12 1-22M59 29c-7-8 8-12 1-22" fill="none" stroke="#fff5d8" stroke-width="3.4"/>
    <path d="M52 65l2.2 6.4 6.4 2.2-6.4 2.2L52 82l-2.2-6.2L43.4 73.6l6.4-2.2Z" fill="#ffd078" stroke="none"/>
    <path d="M15 104h90" fill="none" stroke="#fff4d0" stroke-width="2.4" opacity=".45"/>
  `),
});
