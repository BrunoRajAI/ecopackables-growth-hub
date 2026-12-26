// The six agents, drawn as products from the range. Motion lives in style.css and only runs while .work or .done is set.
const INK = '#12323b', GOLD = '#f2a93b';
const BODY = {
  // printed poly mailer
  leads: `<path fill="#1f55c4" d="M24 42q48 5 96 0l-2 118q-46-4-92 0z"/><path fill="#1846a6" d="M104 43l16-1-2 118-14-1z"/><path fill="#5fd0cf" d="M36 56h38v8H36zM36 68h24v8H36z"/><path fill="#f4ece0" d="M36 84h72v54H36z"/><path fill="#f0702e" d="M100 52l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>`,
  // open mailing box
  recommend: `<path fill="#c4562a" d="M20 84l10-44h84l10 44z"/><path fill="#e88152" d="M34 80l7-33h62l7 33z"/><path fill="#dd6b3a" d="M18 84h108v76H18z"/><path fill="#c4562a" d="M110 84h16v76h-16z"/><path fill="#b04a22" d="M18 84h108v5H18z"/>`,
  // stand-up pouch
  quote: `<path fill="#b3a5ea" d="M32 40h80l6 108q-46 24-92 0z"/><path fill="#9988d8" d="M98 40h14l6 108q-8 5-16 7z"/><path fill="none" stroke="#8575c6" stroke-width="3" d="M31 54h82M31 61h82"/><circle cx="96" cy="77" r="9" fill="#f7e463"/>`,
  // tote bag
  epr: `<path fill="none" stroke="#c9bda8" stroke-width="9" d="M46 70V44q0-18 26-18t26 18v26"/><path fill="#f1eae0" d="M18 62h108l-8 98H26z"/><path fill="#ddd3c4" d="M108 62h18l-8 98h-14z"/><path fill="none" stroke="#7b8a50" stroke-width="3.5" stroke-linecap="round" d="M72 154q-2-14 4-24M72 146l-9-6M74 139l9-5M76 131l-8-6"/>`,
  // kraft paper shopping bag with twisted handles
  reorder: `<path fill="none" stroke="#a3733f" stroke-width="5" d="M50 54V40q0-16 22-16t22 16v14"/><path fill="#cc9f6c" d="M26 52h92v108H26z"/><path fill="#b58654" d="M102 52h16v108h-16z"/><path fill="#7f8f4a" d="M26 138q19-9 38 0t38-2v24H26z"/><path fill="#f4ece0" d="M26 147q19-6 38 0t38 0v5H26z"/><path fill="#8a5a34" d="M38 64h50v7H38z"/>`,
  // premium shopping bag with ribbon handles
  visibility: `<path fill="none" stroke="#6d2438" stroke-width="7" d="M50 66V42q0-16 22-16t22 16v24"/><path fill="#dcb3c1" d="M22 54h100v106H22z"/><path fill="#c397a6" d="M104 54h18v106h-18z"/><path fill="#6d2438" d="M46 54h8v16h-8zM90 54h8v16h-8z"/>`,
};
const LIMB = { leads: '#1846a6', recommend: '#b04a22', quote: '#8575c6', epr: '#a89c86', reorder: '#8a5a34', visibility: '#a97888' };
const PROP = {
  leads: `<g class="p-sweep"><path stroke="${GOLD}" stroke-width="8" stroke-linecap="round" d="M126 122l8-14"/><circle cx="142" cy="90" r="18" fill="#e3f3f0" stroke="${GOLD}" stroke-width="6"/><path d="M132 86q3-7 10-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
  recommend: `<g class="p-measure"><path fill="${GOLD}" d="M134 58h18v72h-18z"/><path stroke="${INK}" stroke-width="2.5" d="M134 68h9M134 78h6M134 88h9M134 98h6M134 108h9M134 118h6"/></g>`,
  quote: `<path fill="#fff" stroke="${INK}" stroke-width="2.5" d="M122 78h36v48h-36z"/><path fill="${GOLD}" d="M132 72h16v11h-16z"/><path class="p-write" pathLength="1" fill="none" stroke="#1f5b69" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M129 97l5 5 9-10"/><path class="p-write late" pathLength="1" fill="none" stroke="#1f5b69" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M129 113l5 5 9-10"/>`,
  epr: `<path stroke="${GOLD}" stroke-width="5" stroke-linecap="round" d="M138 72v56"/><g class="p-tilt" stroke="${GOLD}" stroke-width="4" stroke-linecap="round" fill="${GOLD}"><path d="M120 76h36"/><path stroke-width="2" d="M120 76l-7 18h14zM156 76l-7 18h14z" fill="none"/><path d="M113 95h14M149 95h14"/></g>`,
  reorder: `<circle cx="140" cy="98" r="20" fill="#fff" stroke="${GOLD}" stroke-width="6"/><path class="p-hand" stroke="${INK}" stroke-width="4" stroke-linecap="round" d="M140 98V86"/><path stroke="${INK}" stroke-width="4" stroke-linecap="round" d="M140 98h7"/>`,
  visibility: `<path fill="${GOLD}" d="M118 60h40a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5h-24l-10 11v-11h-6a5 5 0 0 1-5-5V65a5 5 0 0 1 5-5z"/><g fill="${INK}"><circle class="p-dot" cx="126" cy="77" r="4"/><circle class="p-dot d2" cx="138" cy="77" r="4"/><circle class="p-dot d3" cx="150" cy="77" r="4"/></g>`,
};
const MOUTH = { idle: 'M63 118q9 6 18 0', work: 'M67 119h10', done: 'M60 115q12 16 24 0z' };

export const bot = (id, mood) => `<ellipse cx="72" cy="174" rx="50" ry="4" fill="${INK}" opacity=".25"/>
<path stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M54 154v18M90 154v18"/>
<g class="b-body"><path class="b-wave" fill="none" stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M28 116q-16 6-14 20"/>${BODY[id]}
<g class="b-eyes" fill="${INK}"><ellipse cx="58" cy="102" rx="5" ry="6.5"/><ellipse cx="86" cy="102" rx="5" ry="6.5"/></g>
<path d="${MOUTH[mood] || MOUTH.idle}" fill="${mood === 'done' ? INK : 'none'}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
${PROP[id]}<path fill="none" stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M114 128q10 4 ${id === 'leads' ? '14-6' : '20-2'}"/></g>`;
