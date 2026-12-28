const paths = {
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
  history: '<path d="M3 5v5h5M3.7 10a8.5 8.5 0 1 1 .6 6M12 7v5l3 2"/>',
  alerts:
    '<path d="M5.5 10a6.5 6.5 0 0 1 13 0c0 4 2.2 5 2.2 6.5 0 .7-.5 1-1.2 1h-15q-1.2 0-1.2-1C3.3 15 5.5 14 5.5 10M10 21q2 1.4 4 0M12 2v1"/>',
  settings:
    '<path d="M10 2h4l.6 2.5 2.2 1.3 2.5-.6 2 3.5-1.8 1.8v3l1.8 1.8-2 3.5-2.5-.6-2.2 1.3L14 22h-4l-.6-2.5-2.2-1.3-2.5.6-2-3.5 1.8-1.8v-3L2.7 8.7l2-3.5 2.5.6 2.2-1.3z"/><circle cx="12" cy="12" r="3.3"/>',
  pin: '<path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  map: '<path d="M2 5.5 9 3l6 2.5L22 3v15.5L15 21l-6-2.5L2 21zM9 3v15.5M15 5.5V21"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 12h18"/>',
  demo: '<path d="M8 3h8M9 3v7l-6 9q-.5 2 2 2h14q2.5 0 2-2l-6-9V3M7 14h10"/><path d="M10 17h.5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  x: '<path d="M6 6l12 12M6 18 18 6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6.5 5 0 0 1 13 0v1M16 5a3 3 0 0 1 0 6m2 4q4 1 4 5"/>',
  water:
    '<path d="M12 2C10 6 4.5 10 4.5 14a7.5 7.5 0 1 0 15 0C19.5 10 14 6 12 2Z"/>',
  normal:
    '<path d="M2 7q2.5-2 5 0t5 0t5 0t5 0M2 12q2.5-2 5 0t5 0t5 0t5 0M2 17q2.5-2 5 0t5 0t5 0t5 0"/>',
  weak: '<path d="M2 16q2.5-2 5 0t5 0t5 0t5 0M2 20q2.5-2 5 0t5 0t5 0t5 0M12 2v9M8 7l4 4 4-4"/>',
  none: '<path d="M9 6.5 12 2c2 4 7.5 8 7.5 12q0 1-.5 2M6.5 9Q2 16 7 20q5 3 10-1M3 3l18 18"/>',
  intermittent: '<path d="m2 12h5l3-8 4 16 3-8h5"/>',
  mixed: '<path d="M3 7h18l-4-4M21 17H3l4 4"/>',
  few: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .2-1 2M12 17h.01"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  restored: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  expand: '<path d="M4 9V4h5M15 4h5v5M4 15v5h5m6 0h5v-5"/>',
  server:
    '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h1M7 17.5h1"/>',
  shield: '<path d="m12 2 8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6"/>',
  export: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
};
const icon = (k) =>
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' +
  (paths[k] || paths.info) +
  "</svg>";
const brand =
  '<div class="brand"><svg viewBox="0 0 40 44" aria-hidden="true"><path fill="#5246ec" d="M20 1C16 8 2 18 2 27c0 5 2 9 6 12-3-6-1-15 7-19 9-4 11-8 10-13Z"/><path fill="#26afe8" d="M12 40C5 29 18 24 22 22c5-2 7-6 7-10 6 7 10 12 9 17-2 14-18 18-26 11Z"/><path fill="#4942df" d="M12 40c4 3 24 1 26-14 2 13-15 24-26 14Z"/></svg>Watravailibility</div>';
const heroArt = `<svg class="art" preserveAspectRatio="none" viewBox="0 0 440 265" aria-hidden="true">
<defs>
<linearGradient id="wash" x1="0" x2="1"><stop stop-color="#4c3cef"/><stop offset="1" stop-color="#a398ff"/></linearGradient>
<linearGradient id="deep" x1="0" x2="1"><stop stop-color="#3127c6"/><stop offset=".7" stop-color="#4d48fa"/><stop offset="1" stop-color="#657efa"/></linearGradient>
</defs>
<path d="M-5 130C139 110 192 253 360 116Q397 85 443 81V268H-5Z" fill="url(#wash)" opacity=".53"/>
<path d="M-5 164Q76 122 155 180T330 181T450 126V270H-5" fill="#8988ff" opacity=".51"/>
<path d="M0 174Q79 139 175 200T340 187T447 139V270H0Z" fill="url(#deep)" opacity=".91"/>
<path d="M-1 214Q80 180 156 225T332 222T442 183V270H-1Z" fill="#3830d0" opacity=".64"/>
<path d="M134 265Q196 239 240 246T365 235T440 219V265Z" fill="#3b29b6" opacity=".45"/>
<g stroke="#e4e7ff" stroke-opacity=".21" fill="none"><path d="M0 174Q79 139 175 200T340 187T447 139"/><path d="M-3 221Q80 185 156 230T332 227T442 188"/></g></svg>
<svg class="drop" viewBox="0 0 210 242" aria-hidden="true">
<defs>
<linearGradient id="dg" x1="0" y1="0" x2=".95" y2="1"><stop stop-color="#fff"/><stop offset=".32" stop-color="#e0f7ff"/><stop offset=".69" stop-color="#a9c3ff"/><stop offset="1" stop-color="#757cff"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#68efff"/><stop offset="1" stop-color="#3d72fc"/></linearGradient>
<linearGradient id="foam" x1="0" y1=".3" x2=".9" y2=".7"><stop stop-color="#3fbaff"/><stop offset=".67" stop-color="#40dbff"/><stop offset="1" stop-color="#9ddfff"/></linearGradient>
<radialGradient id="ripple"><stop stop-color="#211299" stop-opacity=".55"/><stop offset="1" stop-color="#4931d2" stop-opacity="0"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#95cbff"/></linearGradient>
<clipPath id="sil"><path d="M107 29C95 57 49 89 49 131a58 58 0 1 0 116 0c0-39-41-72-58-102Z"/></clipPath>
</defs>
<ellipse cx="107" cy="210" rx="80" ry="14" fill="url(#ripple)"/>
<g fill="none" stroke="#b9eaff"><ellipse cx="107" cy="207" rx="66" ry="9" opacity=".6"/><ellipse cx="107" cy="207" rx="91" ry="15" opacity=".33"/></g>
<path d="M107 29C95 57 49 89 49 131a58 58 0 1 0 116 0c0-39-41-72-58-102Z" fill="url(#dg)" stroke="url(#rim)" stroke-width="4"/>
<g clip-path="url(#sil)"><path d="M34 123Q71 145 109 124T174 126V200H34" fill="url(#foam)"/>
<path d="M36 126Q64 103 109 126T181 120V205H36" fill="url(#water)"/>
<path d="M35 143Q72 168 120 149T180 155V200H32" fill="#4379fa" opacity=".4"/>
<path d="M34 129Q64 103 109 126T179 118" fill="none" stroke="#c2ffff" stroke-width="2" opacity=".7"/>
<path d="M106 34C91 66 50 103 59 144Q68 187 116 190Q53 197 43 145L40 61Z" fill="#fff" opacity=".36"/>
<path d="M126 57Q192 149 127 184Q179 176 176 124Z" fill="#3438d7" opacity=".24"/>
<g fill="#d1ffff" opacity=".77"><circle cx="87" cy="139" r="3"/><circle cx="102" cy="153" r="1.9"/><circle cx="127" cy="118" r="2.3"/><circle cx="138" cy="146" r="3.5"/></g></g>
<path d="M71 108Q75 96 91 79" stroke="white" stroke-width="8" fill="none" stroke-linecap="round" opacity=".97"/><circle cx="67" cy="121" fill="white" r="4"/>
<g stroke="#ddedff" fill="#fff" fill-opacity=".16" stroke-opacity=".64"><circle cx="39" cy="72" r="6"/><circle cx="174" cy="58" r="9"/><circle cx="186" cy="151" r="5.5"/><circle cx="29" cy="163" r="4"/></g>
<g fill="white"><circle cx="169" cy="55" r="2.2"/><circle cx="37" cy="70" r="1.5"/><circle cx="158" cy="30" r="2.5" opacity=".7"/><circle cx="187" cy="90" r="2"/><circle cx="57" cy="43" r="2.5"/><path d="m29 112 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM146 60l1.5 5.5L153 67l-5.5 1.5L146 74l-1.5-5.5L139 67l5.5-1.5Z"/></g></svg>`;
function mapArt() {
  return `<svg viewBox="0 0 420 280" preserveAspectRatio="none" aria-hidden="true"><defs>
 <pattern id="street" width="102" height="102" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)"><rect width="102" height="102" fill="#ecece8"/>
 <path stroke="#fff" fill="none" stroke-width="5" d="M0 0H102V102H0ZM0 32H102M0 70H102M30 32V70M65 0V32M71 70V102"/>
 <path stroke="#dedfda" stroke-width="8" stroke-dasharray="12 6 8 3" d="M6 11H57M70 21H99M35 43H91M33 59H98M7 82H67M4 93H69"/><rect x="79" y="78" width="15" height="17" fill="#dae5d3"/></pattern>
 <pattern id="east" width="72" height="79" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="72" height="79" fill="#eeede9"/><path stroke="#fff" fill="none" stroke-width="4" d="M0 0H72V79H0ZM0 40H72M39 0V40M24 40V79"/><path stroke="#dedfda" stroke-width="9" stroke-dasharray="9 5 8 5" d="M6 12H37M6 28H37M30 53H70M30 67H70"/><rect x="45" y="7" width="19" height="25" fill="#dfe1dd"/></pattern></defs>
 <rect width="420" height="280" fill="url(#street)"/><path d="M152 -5C164 44 242 51 217 108S158 190 223 285H425V-5Z" fill="url(#east)"/>
 <g fill="#bee2b9" stroke="#d7ead6" stroke-width="3"><path d="m0 0h97l-5 25L42 54 0 47zM221 3l51-6-4 31-37 8zM387 84l50 21-4 53-65-32zM120 224l52-21 11 26-47 29zM238 206l51 22-12 22-48-25zM11 140l45-21 6 14-43 22z"/></g>
 <path d="M-10 240Q25 228 40 246T96 241T167 270L186 299M338 -9Q321 23 347 36T377 76T432 103" stroke="#a9daf7" stroke-width="14" fill="none"/>
 <g fill="none" stroke="#fff" stroke-width="10"><path d="M-10 113 179 25 302 89 430 6M76 -6l115 295M-5 200 229 95 433 202M280 290 423 72M74 293l-61-145"/><path d="M136-12C171 43 247 63 213 124S171 219 225 298"/></g>
 <path d="M136-12C171 43 247 63 213 124S171 219 225 298" stroke="#f5d69f" stroke-width="6" fill="none"/>
 <path d="M-5 200 229 95 433 202" stroke="#ffdfa1" stroke-width="5" fill="none"/>
 <g stroke-width="1.8" stroke-dasharray="6 4" stroke-linejoin="round">
 <path d="M14 82 130 20 196 60 211 96 175 164 165 207 96 240 35 196Z" stroke="#26a77c" fill="#65e2ad" fill-opacity=".15"/>
 <path d="M245 58 300 79 352 56 399 105 393 194 341 258 237 237 206 179 234 118Z" stroke="#d59937" fill="#fac257" fill-opacity=".18"/></g></svg>`;
}
