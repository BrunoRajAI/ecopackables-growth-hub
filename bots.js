// The six agents, drawn as packaging from the range. Motion lives in style.css and only runs while .work or .done is set.
const INK = '#143626', GOLD = '#f2c14e';
const BODY = {
  // kraft mailer
  leads: `<path fill="#d2a878" d="M26 46h92v114H26z"/><path fill="#b98c59" d="M26 46h92L72 84z"/><path fill="#c1965f" d="M104 58l14-12v114h-14z"/>`,
  // shipping box
  recommend: `<path fill="#e2bd8f" d="M18 72h96v88H18z"/><path fill="#f0d3ad" d="M18 72l14-20h96l-14 20z"/><path fill="#b98c59" d="M114 72l14-20v88l-14 20z"/><path fill="#c3e08e" d="M58 72l14-20h16L74 72v14H58z"/>`,
  // recycled poly mailer
  quote: `<path fill="#c3e08e" d="M28 42h88v118H28z"/><path fill="#9dbf62" d="M28 42h88v20H28z"/><path fill="#aece75" d="M102 62h14v98h-14z"/>`,
  // honeycomb padded mailer
  epr: `<rect fill="#ecd9b6" x="22" y="44" width="98" height="116" rx="16"/><path fill="#d8bf93" d="M104 44a16 16 0 0 1 16 16v84a16 16 0 0 1-16 16z"/><path fill="none" stroke="#c9ac7a" stroke-width="2.5" d="M34 66l7-4 7 4v8l-7 4-7-4zM48 66l7-4 7 4v8l-7 4-7-4zM62 66l7-4 7 4v8l-7 4-7-4zM76 66l7-4 7 4v8l-7 4-7-4zM90 66l7-4 7 4v8l-7 4-7-4z"/>`,
  // stand-up pouch
  reorder: `<path fill="#f4f1e4" d="M32 42h80l8 104q-48 26-96 0z"/><path fill="#dcd7c1" d="M98 42h14l8 104q-8 5-18 8z"/><path fill="none" stroke="#b9b496" stroke-width="3" d="M31 56h82M31 63h83"/><path fill="#c3e08e" d="M27 126h91l1 14H25z"/>`,
  // paper garment bag on its hanger
  visibility: `<path fill="none" stroke="#f2c14e" stroke-width="5" stroke-linecap="round" d="M72 44V34q10-3 10-11a10 10 0 0 0-20 0"/><path fill="#a9cdb8" d="M72 40l44 20v100H28V60z"/><path fill="#8bb59d" d="M72 40l44 20v100h-14V54z"/><path fill="none" stroke="#6f9c83" stroke-width="2.5" stroke-dasharray="5 4" d="M72 46v36M36 150h64"/>`,
};
const LIMB = { leads: '#b98c59', recommend: '#b98c59', quote: '#8fb255', epr: '#c9ac7a', reorder: '#b9b496', visibility: '#7fab93' };
const PROP = {
  leads: `<g class="p-sweep"><path stroke="${GOLD}" stroke-width="8" stroke-linecap="round" d="M126 122l8-14"/><circle cx="142" cy="90" r="18" fill="#e3f3f0" stroke="${GOLD}" stroke-width="6"/><path d="M132 86q3-7 10-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
  recommend: `<g class="p-measure"><path fill="${GOLD}" d="M134 58h18v72h-18z"/><path stroke="${INK}" stroke-width="2.5" d="M134 68h9M134 78h6M134 88h9M134 98h6M134 108h9M134 118h6"/></g>`,
  quote: `<path fill="#fff" stroke="${INK}" stroke-width="2.5" d="M122 78h36v48h-36z"/><path fill="${GOLD}" d="M132 72h16v11h-16z"/><path class="p-write" pathLength="1" fill="none" stroke="#1f6b3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M129 97l5 5 9-10"/><path class="p-write late" pathLength="1" fill="none" stroke="#1f6b3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M129 113l5 5 9-10"/>`,
  epr: `<path stroke="${GOLD}" stroke-width="5" stroke-linecap="round" d="M138 72v56"/><g class="p-tilt" stroke="${GOLD}" stroke-width="4" stroke-linecap="round" fill="${GOLD}"><path d="M120 76h36"/><path stroke-width="2" d="M120 76l-7 18h14zM156 76l-7 18h14z" fill="none"/><path d="M113 95h14M149 95h14"/></g>`,
  reorder: `<circle cx="140" cy="98" r="20" fill="#fff" stroke="${GOLD}" stroke-width="6"/><path class="p-hand" stroke="${INK}" stroke-width="4" stroke-linecap="round" d="M140 98V86"/><path stroke="${INK}" stroke-width="4" stroke-linecap="round" d="M140 98h7"/>`,
  visibility: `<path fill="${GOLD}" d="M118 60h40a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5h-24l-10 11v-11h-6a5 5 0 0 1-5-5V65a5 5 0 0 1 5-5z"/><g fill="${INK}"><circle class="p-dot" cx="126" cy="77" r="4"/><circle class="p-dot d2" cx="138" cy="77" r="4"/><circle class="p-dot d3" cx="150" cy="77" r="4"/></g>`,
};
const MOUTH = { idle: 'M63 118q9 6 18 0', work: 'M67 119h10', done: 'M60 115q12 16 24 0z' };

export const bot = (id, mood) => `<ellipse cx="72" cy="174" rx="50" ry="4" fill="#000" opacity=".2"/>
<path stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M54 154v18M90 154v18"/>
<g class="b-body"><path class="b-wave" fill="none" stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M28 116q-16 6-14 20"/>${BODY[id]}
<g class="b-eyes" fill="${INK}"><ellipse cx="58" cy="102" rx="5" ry="6.5"/><ellipse cx="86" cy="102" rx="5" ry="6.5"/></g>
<path d="${MOUTH[mood] || MOUTH.idle}" fill="${mood === 'done' ? INK : 'none'}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
${PROP[id]}<path fill="none" stroke="${LIMB[id]}" stroke-width="8" stroke-linecap="round" d="M114 128q10 4 ${id === 'leads' ? '14-6' : '20-2'}"/></g>`;
