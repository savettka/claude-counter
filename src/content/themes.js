/* Gap decoration themes for the compact input box (the space between "+" and
   the mic). Shared by the content script and the settings popup.
   All markup below is static and written here; no page or user data is ever
   parsed. Each theme = a background, scene pieces, particles and an optional
   mascot whose face follows session usage (data-mood on the .cc-deco root). */
(() => {
	'use strict';

	const NS = 'http://www.w3.org/2000/svg';
	const INK = 'fill="none" stroke="#2a2420" stroke-linecap="round"';

	// Four faces; CSS shows the one matching .cc-deco[data-mood].
	const FACE = `
<g class="cc-face cc-face--happy"><path class="cc-blink" d="M10 18.5 q2 -2.6 4 0 M18 18.5 q2 -2.6 4 0" ${INK} stroke-width="1.7"/><path d="M14.5 21.8 q1.5 1.7 3 0" ${INK} stroke-width="1.7"/></g>
<g class="cc-face cc-face--focus"><path class="cc-blink" d="M12 17.8 v0.5 M20 17.8 v0.5" ${INK} stroke-width="3.8"/><path d="M15 22.6 h2" ${INK} stroke-width="1.7"/></g>
<g class="cc-face cc-face--sweat"><path class="cc-blink" d="M12 17.8 v0.5 M20 17.8 v0.5" ${INK} stroke-width="3.8"/><path d="M14 22.8 q1 -1 2 0 q1 1 2 0" ${INK} stroke-width="1.7"/><path d="M26.5 8 q-2.4 3.4 0 4.8 q2.4 -1.4 0 -4.8 Z" fill="#8ecdf5" stroke="#2a4a66" stroke-width="0.8"/></g>
<g class="cc-face cc-face--dizzy"><path d="M10.5 16.5 l3 3 M13.5 16.5 l-3 3 M18.5 16.5 l3 3 M21.5 16.5 l-3 3" ${INK} stroke-width="1.7"/><path d="M15 23 a1.1 1.1 0 1 0 2 0 a1.1 1.1 0 1 0 -2 0" ${INK} stroke-width="1.7"/></g>`;
	const BLUSH = '<ellipse cx="9" cy="22" rx="2" ry="1.2" fill="#ff8fb0" opacity="0.85"/><ellipse cx="23" cy="22" rx="2" ry="1.2" fill="#ff8fb0" opacity="0.85"/>';

	const BODIES = {
		cat: '<path d="M29 22 q4 -6 0 -10" stroke="#3a332c" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M29 22 q4 -6 0 -10" stroke="#f5ecdc" stroke-width="1.6" fill="none" stroke-linecap="round"/><g stroke="#3a332c" stroke-width="1.7" stroke-linejoin="round"><path d="M7.5 13 L8.5 3.5 L14.5 9 Z" fill="#f5ecdc"/><path d="M24.5 13 L23.5 3.5 L17.5 9 Z" fill="#f5ecdc"/><ellipse cx="16" cy="18.5" rx="11" ry="9.5" fill="#f5ecdc"/></g><path d="M9.3 9 L9.8 5.8 L12 8 Z M22.7 9 L22.2 5.8 L20 8 Z" fill="#f4a3b5"/><circle cx="23" cy="8" r="2.2" fill="#ff7aa6"/>',
		owl: '<g stroke="#2a2440" stroke-width="1.7" stroke-linejoin="round"><path d="M7 11 L6 3 L12.5 8 Z M25 11 L26 3 L19.5 8 Z" fill="#9b86d6"/><ellipse cx="16" cy="18" rx="11" ry="11" fill="#9b86d6"/><path d="M5.5 17 q-4 3 -1 8 q3 -1 4 -4 Z M26.5 17 q4 3 1 8 q-3 -1 -4 -4 Z" fill="#7a66b8"/></g><circle cx="12" cy="17.5" r="4.6" fill="#f3eeff"/><circle cx="20" cy="17.5" r="4.6" fill="#f3eeff"/><path d="M15 20.3 h2 l-1 1.8 Z" fill="#f2b84b"/><path d="M10 25 h2 M14 26 h2 M18 26 h2" stroke="#d7cdf5" stroke-width="1" stroke-linecap="round"/>',
		fox: '<path d="M27 24 q6 -2 4 -9 q-4 2 -5 6" fill="#f08a4b" stroke="#3a332c" stroke-width="1.5" stroke-linejoin="round"/><g stroke="#3a332c" stroke-width="1.7" stroke-linejoin="round"><path d="M6 14 L7 3 L14 9 Z M26 14 L25 3 L18 9 Z" fill="#f08a4b"/><ellipse cx="16" cy="18.5" rx="11" ry="9" fill="#f08a4b"/></g><path d="M8.5 9.5 L8.8 6 L11.5 8.4 Z M23.5 9.5 L23.2 6 L20.5 8.4 Z" fill="#3a332c"/><ellipse cx="16" cy="23" rx="7.5" ry="4.2" fill="#fff4e6"/><circle cx="16" cy="20.8" r="0.9" fill="#3a332c"/>',
		penguin: '<ellipse cx="16" cy="18" rx="11" ry="11" fill="#2f3e52" stroke="#0e141c" stroke-width="1.7"/><ellipse cx="16" cy="19" rx="8.2" ry="7.6" fill="#f4f7fb"/><path d="M15 20.4 h2 l-1 1.4 Z" fill="#f2a33a"/><path d="M7.5 26 q8.5 3.6 17 0" stroke="#e5484d" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M22 27 l2 4 l2 -1" stroke="#e5484d" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M9 3.5 q7 -4 14 0 l-1 3 q-6 -2.5 -12 0 Z" fill="#e5484d"/><circle cx="16" cy="1.6" r="1.8" fill="#fff"/>',
		jelly: '<path d="M9 21 q-1.5 4 0 8 M13 21 q1.5 4 0 9 M19 21 q-1.5 4 0 9 M23 21 q1.5 4 0 8" stroke="#ffb3e6" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M4.5 21.5 Q4.5 6 16 6 Q27.5 6 27.5 21.5 Z" fill="#f7c6ff" stroke="#3a2a40" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 13 q2 -4 6 -5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.8"/>',
		slime: '<g shape-rendering="crispEdges"><g fill="#1b4d26"><rect x="9" y="5" width="14" height="2"/><rect x="6" y="7" width="20" height="2"/><rect x="4" y="9" width="24" height="20"/></g><g fill="#7bd88f"><rect x="10" y="7" width="12" height="2"/><rect x="7" y="9" width="18" height="2"/><rect x="6" y="11" width="20" height="16"/></g><rect x="8" y="12" width="3" height="3" fill="#d8ffe0"/><rect x="10" y="2" width="12" height="3" fill="#ffd34d"/><rect x="12" y="0" width="2" height="2" fill="#ffd34d"/><rect x="18" y="0" width="2" height="2" fill="#ffd34d"/></g>'
	};

	const R = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
	const windy = (n, cls, colors, base) =>
		R(n, (i) => ({
			cls,
			style: `top:${1 + ((i * 7) % 17)}px;${colors ? `background:${colors[i % colors.length]};` : ''}animation-duration:${base + ((i * 1.3) % 3)}s;animation-delay:${-i * (base / n)}s`
		}));
	const sparks = (n, color, size) =>
		R(n, (i) => ({
			cls: 'cc-p-tw',
			txt: '✦',
			style: `left:${8 + i * (84 / n)}%;top:${i % 2 ? 14 : 2}px;font-size:${size}px;color:${color};text-shadow:0 0 6px ${color};animation-duration:${1.2 + (i % 3) * 0.4}s;animation-delay:${-i * 0.35}s`
		}));
	const groundSvg = (paths) =>
		`<svg xmlns="${NS}" width="100%" height="28" viewBox="0 0 1000 30" preserveAspectRatio="none">${paths}</svg>`;

	const THEMES = [
		{
			id: 'sakura', name: 'Sakura cat', body: 'cat', move: 'hop', blush: true,
			bg: 'linear-gradient(90deg,#4a1d3c,#8a3d63 50%,#d0668f)', halo: 'rgba(255,110,160,0.55)',
			scene: [
				{ svg: `<svg xmlns="${NS}" width="150" height="28" viewBox="0 0 150 30"><path d="M150 4 Q110 6 92 14 Q78 20 60 18 M112 7 Q104 0 96 2 M98 12 Q92 22 84 26" stroke="#3b1a2e" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="#ffc2d4"><circle cx="96" cy="3" r="3.4"/><circle cx="84" cy="25" r="3"/><circle cx="70" cy="19" r="3.6"/><circle cx="120" cy="7" r="4"/><circle cx="138" cy="4" r="3.2"/><circle cx="106" cy="11" r="2.6"/></g><g fill="#fff1f5"><circle cx="96" cy="3" r="1"/><circle cx="70" cy="19" r="1.1"/><circle cx="120" cy="7" r="1.2"/></g></svg>`, style: 'right:0;top:0' }
			],
			parts: () => [...windy(16, 'cc-p-petal', null, 6), ...sparks(5, '#ffe08a', 10)]
		},
		{
			id: 'night', name: 'Night owl', body: 'owl', move: 'fly', blush: true,
			bg: 'linear-gradient(90deg,#0b1030,#1b2564 55%,#34449a)', halo: 'rgba(110,130,255,0.55)',
			scene: [
				{ div: 'cc-moon', style: 'right:46px;top:4px' },
				{ svg: groundSvg('<path d="M0 30 L0 22 Q90 12 180 21 T360 19 T540 23 T720 15 T900 22 L1000 18 L1000 30 Z" fill="#0a0e24"/><path d="M0 30 L0 26 Q140 20 300 26 T620 25 T1000 24 L1000 30 Z" fill="#05081a"/>'), style: 'left:0;bottom:0;width:100%' }
			],
			parts: () => [
				...R(22, (i) => ({ cls: 'cc-p-dot', style: `left:${(i * 41) % 98}%;top:${2 + ((i * 13) % 15)}px;animation-duration:${1.5 + (i % 4) * 0.6}s;animation-delay:${-i * 0.3}s` })),
				...R(3, (i) => ({ cls: 'cc-p-star', style: `left:${40 + i * 22}%;top:2px;animation-duration:${3.5 + i}s;animation-delay:${-i * 1.4}s` }))
			]
		},
		{
			id: 'autumn', name: 'Autumn fox', body: 'fox', move: 'hop', blush: true,
			bg: 'linear-gradient(90deg,#3d1508,#8a3a14 50%,#d9782a)', halo: 'rgba(240,120,60,0.55)',
			scene: [
				{ svg: groundSvg('<path d="M0 30 L0 25 Q250 21 500 25 T1000 24 L1000 30 Z" fill="#3a160a"/><path d="M60 25 l3 -6 l3 6 M210 24 l2 -5 l3 5 M420 25 l3 -7 l3 7 M640 25 l2 -5 l3 5 M860 24 l3 -6 l3 6" stroke="#6b2d12" stroke-width="2" fill="none"/>'), style: 'left:0;bottom:0;width:100%' }
			],
			parts: () => windy(14, 'cc-p-leaf', ['#ffb347', '#e5533d', '#f2d04b', '#c2401f'], 4.5)
		},
		{
			id: 'winter', name: 'Winter penguin', body: 'penguin', move: 'slide', blush: true,
			bg: 'linear-gradient(90deg,#17304f,#3e6d99 55%,#9cc8ea)', halo: 'rgba(150,205,255,0.55)',
			scene: [
				{ svg: groundSvg('<path d="M0 30 L0 24 Q120 17 260 24 Q380 19 520 25 Q680 16 820 24 Q910 20 1000 23 L1000 30 Z" fill="#eef6ff"/><path d="M0 30 L0 27 Q300 24 600 27 T1000 26 L1000 30 Z" fill="#c9e2f7"/>'), style: 'left:0;bottom:0;width:100%' },
				{ svg: `<svg xmlns="${NS}" width="16" height="22" viewBox="0 0 16 22"><path d="M8 0 L15 16 L1 16 Z M8 5 L13 18 L3 18 Z" fill="#1f5a45"/><rect x="7" y="17" width="2" height="4" fill="#5a3a22"/><path d="M8 0 L10 5 L6 5 Z" fill="#fff"/></svg>`, style: 'right:30px;bottom:3px' }
			],
			parts: () => [
				...R(18, (i) => ({ cls: 'cc-p-snow', style: `left:${(i * 37) % 100}%;top:0;width:2px;height:2px;opacity:.6;animation-duration:${4 + (i % 3)}s;animation-delay:${-i * 0.5}s` })),
				...R(12, (i) => ({ cls: 'cc-p-snow', style: `left:${(i * 53 + 7) % 100}%;top:0;width:4px;height:4px;animation-duration:${2 + (i % 3) * 0.5}s;animation-delay:${-i * 0.4}s` }))
			]
		},
		{
			id: 'ocean', name: 'Ocean jellyfish', body: 'jelly', move: 'squash', faceY: -3, blush: true,
			bg: 'linear-gradient(180deg,#2aa5b3,#0c4a63)', halo: 'rgba(60,210,220,0.55)',
			scene: [
				{ svg: `<svg xmlns="${NS}" width="100%" height="6" viewBox="0 0 200 6" preserveAspectRatio="none"><path d="M0 0 L0 3 Q5 6 10 3 T20 3 T30 3 T40 3 T50 3 T60 3 T70 3 T80 3 T90 3 T100 3 T110 3 T120 3 T130 3 T140 3 T150 3 T160 3 T170 3 T180 3 T190 3 T200 3 L200 0 Z" fill="rgba(255,255,255,0.22)"/></svg>`, cls: 'cc-wave', style: 'left:0;top:0;width:200%;height:6px' },
				{ svg: `<svg xmlns="${NS}" width="8" height="18" viewBox="0 0 8 18"><path d="M4 18 Q0 13 4 9 Q8 5 4 0" stroke="#3fbf8a" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`, cls: 'cc-sway', style: 'left:22%;bottom:0' },
				{ svg: `<svg xmlns="${NS}" width="8" height="22" viewBox="0 0 8 22"><path d="M4 22 Q0 16 4 11 Q8 6 4 0" stroke="#2fa37a" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`, cls: 'cc-sway', style: 'left:58%;bottom:0;animation-delay:-1s' },
				{ svg: `<svg xmlns="${NS}" width="8" height="15" viewBox="0 0 8 15"><path d="M4 15 Q0 11 4 7 Q8 3 4 0" stroke="#3fbf8a" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`, cls: 'cc-sway', style: 'left:83%;bottom:0;animation-delay:-.5s' },
				{ svg: `<svg xmlns="${NS}" width="30" height="10" viewBox="0 0 30 10"><g fill="#ffb347"><path d="M2 3 q3 -2 6 0 q-3 2 -6 0 Z M8 3 l2 -1.5 v3 Z"/><path d="M12 7 q3 -2 6 0 q-3 2 -6 0 Z M18 7 l2 -1.5 v3 Z"/><path d="M20 2 q3 -2 6 0 q-3 2 -6 0 Z M26 2 l2 -1.5 v3 Z"/></g></svg>`, cls: 'cc-swim', style: 'top:8px' }
			],
			parts: () => R(14, (i) => {
				const s = 3 + (i % 3) * 2.5;
				return { cls: 'cc-p-bub', style: `left:${4 + ((i * 29) % 92)}%;top:0;width:${s}px;height:${s}px;animation-duration:${2.2 + (i % 3) * 0.8}s;animation-delay:${-i * 0.45}s` };
			})
		},
		{
			id: 'pixel', name: 'Pixel slime', body: 'slime', move: 'shop', blush: false,
			bg: 'linear-gradient(180deg,#2b1b55,#4a2f86)', halo: 'rgba(123,216,143,0.5)',
			scene: [
				{ div: 'cc-cloud cc-cloud--big', style: 'top:4px' },
				{ div: 'cc-cloud cc-cloud--small', style: 'top:10px;animation-delay:-15s' },
				{ div: 'cc-grass', style: 'left:0;right:0;bottom:0' }
			],
			parts: () => R(5, (i) => ({ cls: 'cc-p-coin', style: `left:${14 + i * 17}%;top:${i % 2 ? 9 : 5}px;animation-delay:${-i * 0.22}s` }))
		},
		{
			id: 'neon', name: 'Neon meter', body: null,
			bg: 'linear-gradient(90deg,#0d0b1a,#15122b)', halo: 'rgba(0,224,255,0.4)',
			scene: [{ div: 'cc-neon', style: 'left:12px;right:64px;top:11px' }, { div: 'cc-neon__label', style: 'right:10px;top:6px' }],
			parts: () => sparks(6, '#ff4fd8', 8)
		},
		{
			// Angel themes: a word, not a mascot. Accent colour (--cc-acc) follows
			// session usage through data-mood in CSS.
			id: 'blush', name: 'Angel blush', body: null, angel: 'blush',
			bg: 'linear-gradient(180deg,#f8ebe6,#f0dbd3)',
			shadow: 'inset 0 0 0 1px rgba(120,60,60,0.14), 0 0 14px rgba(240,190,180,0.3)',
			scene: [
				{ svg: `<svg xmlns="${NS}" width="10" height="14" viewBox="0 0 10 14" overflow="visible"><g><path class="cc-acc-s" d="M5 13.5V3M5 1c3 2 3.5 6 0 9.5C1.5 7 2 3 5 1Z" fill="none" stroke-width="0.9" stroke-linecap="round"/></g></svg>`, cls: 'cc-feather', style: 'top:6px' }
			],
			parts: () => []
		},
		{
			id: 'ivory', name: 'Angel ivory', body: null, angel: 'ivory',
			bg: '#efe7d8',
			shadow: 'inset 0 1px 3px rgba(90,70,40,0.35), inset 0 -1px 0 rgba(255,255,255,0.6)',
			scene: [{ div: 'cc-rake', style: 'left:0;right:0;top:0;bottom:0' }],
			parts: () => []
		}
	];

	const WING = `<svg xmlns="${NS}" width="20" height="14" viewBox="0 0 20 14"><path class="cc-acc-s" d="M19 12C14 12 6 10 1.5 2.5c4 1 8.5 3 11.5 6.5M19 12c-5-1-10-4-12.5-8.5M19 12c-4-2-6.5-5-7.5-9" fill="none" stroke-width="1.15" stroke-linecap="round"/></svg>`;
	const HALO = {
		blush: `<svg xmlns="${NS}" width="16" height="5" viewBox="0 0 16 5"><ellipse class="cc-acc-s" cx="8" cy="2.5" rx="7" ry="1.8" fill="none" stroke-width="1.1"/></svg>`,
		ivory: `<svg xmlns="${NS}" width="15" height="5" viewBox="0 0 15 5"><ellipse class="cc-acc-s" cx="7.5" cy="2.5" rx="6.6" ry="1.8" fill="none" stroke-width="1.3"/></svg>`
	};

	// The centred "Angel" word with its halo, between wings (blush) or two
	// small diamonds (ivory). Built from static markup and textContent only.
	function angelRow(kind) {
		const row = document.createElement('div');
		row.className = 'cc-ab cc-angel';
		const side = (right) => {
			const el = document.createElement('span');
			if (kind === 'blush') {
				el.className = `cc-angel__wing${right ? ' cc-angel__wing--r' : ''}`;
				el.appendChild(parseSvg(WING));
			} else {
				el.className = 'cc-angel__tick';
			}
			return el;
		};
		const word = document.createElement('span');
		word.className = 'cc-angel__word';
		word.textContent = 'Angel';
		const halo = parseSvg(HALO[kind]);
		halo.setAttribute('class', 'cc-angel__halo');
		word.appendChild(halo);
		row.append(side(false), word, side(true));
		return row;
	}

	const byId = Object.fromEntries(THEMES.map((t) => [t.id, t]));

	function parseSvg(markup) {
		const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
		return document.importNode(doc.documentElement, true);
	}

	function piece(spec) {
		let el;
		if (spec.svg) {
			el = parseSvg(spec.svg);
			el.setAttribute('class', `cc-ab ${spec.cls || ''}`.trim());
		} else {
			el = document.createElement('div');
			el.className = `cc-ab ${spec.div}`;
		}
		el.setAttribute('style', spec.style || '');
		return el;
	}

	// Returns a fresh .cc-deco element for the theme, or null for "off".
	function build(id) {
		const t = byId[id];
		if (!t) return null;
		const deco = document.createElement('div');
		deco.className = `cc-deco cc-deco--${t.id}`;
		deco.setAttribute('aria-hidden', 'true');
		deco.dataset.mood = 'happy';
		deco.style.background = t.bg;
		deco.style.boxShadow = t.shadow || `inset 0 0 0 1px rgba(255,255,255,0.08), 0 0 18px ${t.halo}`;
		deco.style.setProperty('--cc-pct', '0%');

		// Scene and particles are clipped to the rounded gap; the mascot and its
		// speech bubble are not, so the bubble can pop up above the gap.
		const clip = document.createElement('div');
		clip.className = 'cc-deco__clip';
		deco.appendChild(clip);
		for (const s of t.scene) clip.appendChild(piece(s));
		if (t.id === 'neon') {
			const fill = document.createElement('div');
			fill.className = 'cc-neon__fill';
			const comet = document.createElement('span');
			comet.className = 'cc-neon__comet';
			fill.appendChild(comet);
			clip.querySelector('.cc-neon').appendChild(fill);
		}
		if (t.angel) clip.appendChild(angelRow(t.angel));
		for (const p of t.parts()) {
			const el = document.createElement('span');
			el.className = `cc-p ${p.cls}`;
			el.setAttribute('style', p.style);
			if (p.txt) el.textContent = p.txt;
			clip.appendChild(el);
		}
		if (t.body) {
			const walk = document.createElement('div');
			walk.className = 'cc-walk';
			const face = `<g transform="translate(0 ${t.faceY || 0})">${FACE}</g>`;
			const mascot = parseSvg(
				`<svg xmlns="${NS}" width="28" height="28" viewBox="0 0 32 32">${BODIES[t.body]}${t.blush ? BLUSH : ''}${face}</svg>`
			);
			mascot.setAttribute('class', `cc-mover cc-move--${t.move}`);
			mascot.style.filter = `drop-shadow(0 0 5px ${t.halo}) drop-shadow(0 2px 0 rgba(0,0,0,0.35))`;
			// Only the mascot turns round; the bubble must never read mirrored.
			const flip = document.createElement('div');
			flip.className = 'cc-flip';
			flip.appendChild(mascot);
			const bubble = document.createElement('div');
			bubble.className = 'cc-bubble';
			walk.append(flip, bubble);
			// Hover pauses the walk and shows the bubble (CSS). Click: jump and
			// show session + weekly for a few seconds. Never refreshes usage.
			walk.addEventListener('click', (e) => {
				e.preventDefault();
				e.stopPropagation();
				clearTimeout(walk._ccPoke);
				walk.classList.remove('cc-walk--poke');
				void walk.offsetWidth;
				walk.classList.add('cc-walk--poke');
				bubble.textContent = deco._ccDetail || bubble.textContent;
				walk._ccPoke = setTimeout(() => {
					walk.classList.remove('cc-walk--poke');
					bubble.textContent = deco._ccLine || '';
				}, 3000);
			});
			deco.appendChild(walk);
		}
		return deco;
	}

	function moodFor(pct) {
		return pct >= 95 ? 'dizzy' : pct >= 80 ? 'sweat' : pct >= 50 ? 'focus' : 'happy';
	}

	const LINES = {
		happy: 'all good',
		focus: 'pace yourself',
		sweat: 'getting close!',
		dizzy: 'nearly out!'
	};

	function setUsage(deco, pct, weeklyPct) {
		if (!deco) return;
		const p = Math.max(0, Math.min(100, Number(pct) || 0));
		const mood = moodFor(p);
		deco.dataset.mood = mood;
		const shown = Math.round(p);
		deco._ccLine = `${shown}% · ${LINES[mood]}`;
		deco._ccDetail = typeof weeklyPct === 'number'
			? `Session ${shown}% · Weekly ${Math.round(weeklyPct)}%`
			: `Session ${shown}%`;
		const bubble = deco.querySelector('.cc-bubble');
		const walk = deco.querySelector('.cc-walk');
		if (bubble && !(walk && walk.classList.contains('cc-walk--poke'))) bubble.textContent = deco._ccLine;
		deco.style.setProperty('--cc-pct', `${p}%`);
		const label = deco.querySelector('.cc-neon__label');
		if (label) label.textContent = `${Math.round(p)}%`;
	}

	const root = typeof window !== 'undefined' ? window : globalThis;
	root.CCThemes = {
		DEFAULT: 'sakura',
		STORAGE_KEY: 'ccTheme',
		list: [...THEMES.map((t) => ({ id: t.id, name: t.name })), { id: 'off', name: 'Off' }],
		build,
		setUsage
	};
})();
