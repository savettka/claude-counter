(() => {
	'use strict';

	const T = window.CCThemes;
	const form = document.getElementById('themes');
	const status = document.getElementById('status');
	const store = chrome.storage.sync;
	const PREVIEW_PCT = 18;

	function render(current) {
		form.textContent = '';
		for (const t of T.list) {
			const label = document.createElement('label');
			label.className = 'cc-opt';

			const input = document.createElement('input');
			input.type = 'radio';
			input.name = 'theme';
			input.value = t.id;
			input.checked = t.id === current;
			input.addEventListener('change', () => save(t.id, t.name));

			const name = document.createElement('span');
			name.className = 'cc-opt__name';
			name.textContent = t.name;
			const tick = document.createElement('span');
			tick.className = 'cc-opt__tick';
			tick.textContent = 'In use';
			name.appendChild(tick);

			label.append(input, name);
			if (t.id === 'off') {
				const off = document.createElement('div');
				off.className = 'cc-opt__off';
				off.textContent = 'No decoration';
				label.appendChild(off);
			} else {
				const deco = T.build(t.id);
				deco.classList.add('cc-deco--preview');
				T.setUsage(deco, PREVIEW_PCT);
				label.appendChild(deco);
			}
			form.appendChild(label);
		}
	}

	function save(id, name) {
		store.set({ [T.STORAGE_KEY]: id }, () => {
			status.textContent = chrome.runtime.lastError
				? `Could not save: ${chrome.runtime.lastError.message}`
				: `${name} saved. Open claude.ai tabs update straight away.`;
		});
	}

	store.get(T.STORAGE_KEY, (res) => render((res && res[T.STORAGE_KEY]) || T.DEFAULT));
})();
