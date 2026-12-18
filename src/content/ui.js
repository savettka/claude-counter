(() => {
	'use strict';

	const CC = (globalThis.ClaudeCounter = globalThis.ClaudeCounter || {});

	function formatSeconds(totalSeconds) {
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		return `${minutes}:${String(seconds).padStart(2, '0')}`;
	}

	function formatResetCountdown(timestampMs) {
		const diffMs = timestampMs - Date.now();
		if (diffMs <= 0) return '0m';

		const totalMinutes = Math.round(diffMs / (1000 * 60));
		if (totalMinutes < 60) return `${totalMinutes}m`;

		const hours = Math.floor(totalMinutes / 60);
		const minutes = totalMinutes % 60;
		if (hours < 24) return `${hours}h ${minutes}m`;

		const days = Math.floor(hours / 24);
		const remHours = hours % 24;
		return `${days}d ${remHours}h`;
	}

	const PACE_HINT = Object.freeze({
		under: 'Under pace: plenty left for the rest of the window.',
		on: 'On track: usage is in step with time passed.',
		ahead: 'Ahead of pace: you are using it faster than time is passing.',
		well: 'Well ahead: at this rate you may hit the limit before it resets.',
		limit: 'Limit reached: wait for the reset.'
	});

	/**
	 * Compare usage % with the share of the window already gone.
	 * diff = used% - elapsed% (percentage points).
	 */
	function computePace(usedPct, startMs, resetMs, now) {
		if (typeof usedPct !== 'number' || !Number.isFinite(startMs) || !Number.isFinite(resetMs) || resetMs <= startMs) return null;
		const elapsedPct = Math.max(0, Math.min(100, ((now - startMs) / (resetMs - startMs)) * 100));
		if (usedPct >= 99.5) return { key: 'limit', level: 'bad', label: 'limit reached', elapsedPct };
		const diff = usedPct - elapsedPct;
		if (diff <= -15) return { key: 'under', level: 'ok', label: 'under pace', elapsedPct };
		if (diff <= 5) return { key: 'on', level: 'ok', label: 'on track', elapsedPct };
		if (diff <= 20) return { key: 'ahead', level: 'warn', label: 'ahead of pace', elapsedPct };
		return { key: 'well', level: 'bad', label: 'well ahead', elapsedPct };
	}

	function setupTooltip(element, tooltip, { topOffset = 10 } = {}) {
		if (!element || !tooltip) return;
		if (element.hasAttribute('data-tooltip-setup')) return;
		element.setAttribute('data-tooltip-setup', 'true');
		element.classList.add('cc-tooltipTrigger');

		let pressTimer;
		let hideTimer;

		const show = () => {
			// Only one tooltip at a time.
			document.querySelectorAll('.cc-tooltip').forEach((t) => {
				if (t !== tooltip) t.style.opacity = '0';
			});
			const rect = element.getBoundingClientRect();
			tooltip.style.opacity = '1';
			const tipRect = tooltip.getBoundingClientRect();

			let left = rect.left + rect.width / 2;
			if (left + tipRect.width / 2 > window.innerWidth) left = window.innerWidth - tipRect.width / 2 - 10;
			if (left - tipRect.width / 2 < 0) left = tipRect.width / 2 + 10;

			let top = rect.top - tipRect.height - topOffset;
			if (top < 10) top = rect.bottom + 10;

			tooltip.style.left = `${left}px`;
			tooltip.style.top = `${top}px`;
			tooltip.style.transform = 'translateX(-50%)';
		};

		const hide = () => {
			tooltip.style.opacity = '0';
			clearTimeout(hideTimer);
		};

		element.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'touch' || e.pointerType === 'pen') {
				pressTimer = setTimeout(() => {
					show();
					hideTimer = setTimeout(hide, 3000);
				}, 500);
			}
		});

		element.addEventListener('pointerup', () => clearTimeout(pressTimer));
		element.addEventListener('pointercancel', () => {
			clearTimeout(pressTimer);
			hide();
		});

		element.addEventListener('pointerenter', (e) => {
			if (e.pointerType === 'mouse') show();
		});

		element.addEventListener('pointerleave', (e) => {
			if (e.pointerType === 'mouse') hide();
		});
	}

	function makeTooltip(text) {
		const tip = document.createElement('div');
		tip.className = 'cc-tooltip';
		tip.textContent = text;
		document.body.appendChild(tip);
		return tip;
	}

	class CounterUI {
		constructor({ onUsageRefresh } = {}) {
			this.onUsageRefresh = onUsageRefresh || null;

			this.headerContainer = null;
			this.headerDisplay = null;
			this.lengthGroup = null;
			this.lengthDisplay = null;
			this.cachedDisplay = null;
			this.lengthBar = null;
			this.lengthTooltip = null;
			this.lastCachedUntilMs = null;
			this.pendingCache = false;

			this.usageLine = null;
			this.sessionUsageSpan = null;
			this.weeklyUsageSpan = null;
			this.sessionBar = null;
			this.sessionBarFill = null;
			this.weeklyBar = null;
			this.weeklyBarFill = null;
			this.sessionResetMs = null;
			this.weeklyResetMs = null;
			this.sessionMarker = null;
			this.weeklyMarker = null;
			this.sessionWindowStartMs = null;
			this.weeklyWindowStartMs = null;
			this.refreshingUsage = false;
			this.sessionPct = null;
			this.weeklyPct = null;
			this.sessionTooltip = null;
			this.weeklyTooltip = null;

			this.domObserver = null;
		}

		getProgressChrome() {
			const root = document.documentElement;
			const modeDark = root.dataset?.mode === 'dark';
			const modeLight = root.dataset?.mode === 'light';
			const isDark = modeDark && !modeLight;

			return {
				strokeColor: isDark ? CC.COLORS.PROGRESS_OUTLINE_DARK : CC.COLORS.PROGRESS_OUTLINE_LIGHT,
				fillColor: isDark ? CC.COLORS.PROGRESS_FILL_DARK : CC.COLORS.PROGRESS_FILL_LIGHT,
				markerColor: isDark ? CC.COLORS.PROGRESS_MARKER_DARK : CC.COLORS.PROGRESS_MARKER_LIGHT,
				boldColor: isDark ? CC.COLORS.BOLD_DARK : CC.COLORS.BOLD_LIGHT
			};
		}

		refreshProgressChrome() {
			const { strokeColor, fillColor, markerColor } = this.getProgressChrome();

			const applyBarChrome = (bar, { fillWarn } = {}) => {
				if (!bar) return;
				bar.style.setProperty('--cc-stroke', strokeColor);
				bar.style.setProperty('--cc-fill', fillColor);
				bar.style.setProperty('--cc-fill-warn', fillWarn ?? fillColor);
				bar.style.setProperty('--cc-marker', markerColor);
			};

			applyBarChrome(this.lengthBar, { fillWarn: fillColor });
			applyBarChrome(this.sessionBar, { fillWarn: CC.COLORS.RED_WARNING });
			applyBarChrome(this.weeklyBar, { fillWarn: CC.COLORS.RED_WARNING });
		}

		initialize() {
			// Header container (tokens + cache timer)
			this.headerContainer = document.createElement('div');
			this.headerContainer.className = 'text-text-500 text-xs !px-1 cc-header';

			this.headerDisplay = document.createElement('span');
			this.headerDisplay.className = 'cc-headerItem';

			this.lengthGroup = document.createElement('span');
			this.lengthDisplay = document.createElement('span');
			this.cachedDisplay = document.createElement('span');
			this.cacheTimeSpan = null; // reference to inner time span

			this.lengthGroup.appendChild(this.lengthDisplay);
			this.headerDisplay.appendChild(this.lengthGroup);

			// Usage line (session + weekly)
			this._initUsageLine();

			this._setupTooltips();
			this._observeDom();
			this._observeTheme();
		}

		_observeTheme() {
			// Watch for theme changes (data-mode attribute on <html>)
			const observer = new MutationObserver(() => this.refreshProgressChrome());
			observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
		}

		_observeDom() {
			// Track pending reattach attempts independently
			let usageReattachPending = false;
			let headerReattachPending = false;

			this.domObserver = new MutationObserver(() => {
				const usageMissing = this.usageLine && !document.contains(this.usageLine);
				const headerMissing = !document.contains(this.headerContainer);

				if (usageMissing && !usageReattachPending) {
					usageReattachPending = true;
					CC.waitForElement(CC.DOM.MODEL_SELECTOR_DROPDOWN, 60000).then((el) => {
						usageReattachPending = false;
						if (el) this.attachUsageLine();
					});
				}

				if (headerMissing && !headerReattachPending) {
					headerReattachPending = true;
					CC.waitForElement(CC.DOM.CHAT_MENU_TRIGGER, 60000).then((el) => {
						headerReattachPending = false;
						if (el) this.attachHeader();
					});
				}
			});
			this.domObserver.observe(document.body, { childList: true, subtree: true });
		}

		// Decoration for the empty gap between "+" and the mic in the compact
		// layout. The theme (see themes.js) is picked in the toolbar popup and
		// kept in chrome.storage.sync; changes apply live. Shown only by CSS when
		// the row has .cc-usageRow--clearToolbar.
		_initDecoTheme() {
			const T = window.CCThemes;
			if (!T) return;
			this._applyDecoTheme(T.DEFAULT);
			const store = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;
			if (!store) return;
			try {
				store.get(T.STORAGE_KEY, (res) => {
					const id = res && res[T.STORAGE_KEY];
					if (id) this._applyDecoTheme(id);
				});
				chrome.storage.onChanged.addListener((changes, area) => {
					if (area === 'sync' && changes[T.STORAGE_KEY]) this._applyDecoTheme(changes[T.STORAGE_KEY].newValue || T.DEFAULT);
				});
			} catch {
				// Extension context gone (reloaded); keep the current theme.
			}
		}

		_applyDecoTheme(id) {
			if (id === this.decoThemeId && (this.decoEl || id === 'off')) return;
			this.decoThemeId = id;
			if (this.decoEl) this.decoEl.remove();
			this.decoEl = window.CCThemes ? window.CCThemes.build(id) : null;
			if (this.decoEl && this.usageLine) this.usageLine.appendChild(this.decoEl);
			this._updateDecoMood();
		}

		_updateDecoMood() {
			if (!this.decoEl || !window.CCThemes) return;
			window.CCThemes.setUsage(
				this.decoEl,
				typeof this.sessionPct === 'number' ? this.sessionPct : 0,
				typeof this.weeklyPct === 'number' ? this.weeklyPct : null
			);
		}

		_initUsageLine() {
			this.usageLine = document.createElement('div');
			this.usageLine.className =
				'cc-usageRow cc-hidden flex flex-row items-center gap-3 w-full';

			this.sessionUsageSpan = document.createElement('span');
			this.sessionUsageSpan.className = 'cc-usageText';

			this.sessionBar = document.createElement('div');
			this.sessionBar.className = 'cc-bar cc-bar--usage';
			this.sessionBarFill = document.createElement('div');
			this.sessionBarFill.className = 'cc-bar__fill';
			this.sessionMarker = document.createElement('div');
			this.sessionMarker.className = 'cc-bar__marker cc-hidden';
			this.sessionMarker.style.left = '0%';
			this.sessionBar.appendChild(this.sessionBarFill);
			this.sessionBar.appendChild(this.sessionMarker);

			this.weeklyUsageSpan = document.createElement('span');
			this.weeklyUsageSpan.className = 'cc-usageText';

			this.weeklyBar = document.createElement('div');
			this.weeklyBar.className = 'cc-bar cc-bar--usage';
			this.weeklyBarFill = document.createElement('div');
			this.weeklyBarFill.className = 'cc-bar__fill';
			this.weeklyMarker = document.createElement('div');
			this.weeklyMarker.className = 'cc-bar__marker cc-hidden';
			this.weeklyMarker.style.left = '0%';
			this.weeklyBar.appendChild(this.weeklyBarFill);
			this.weeklyBar.appendChild(this.weeklyMarker);

			this.sessionGroup = document.createElement('div');
			this.sessionGroup.className = 'cc-usageGroup';
			this.sessionGroup.appendChild(this.sessionUsageSpan);
			this.sessionGroup.appendChild(this.sessionBar);

			this.weeklyGroup = document.createElement('div');
			this.weeklyGroup.className = 'cc-usageGroup cc-usageGroup--weekly';
			this.weeklyGroup.appendChild(this.weeklyBar);
			this.weeklyGroup.appendChild(this.weeklyUsageSpan);

			this.usageLine.appendChild(this.sessionGroup);
			this.usageLine.appendChild(this.weeklyGroup);

			this._initDecoTheme();

			this.refreshProgressChrome();

			this.usageLine.addEventListener('click', async () => {
				if (!this.onUsageRefresh || this.refreshingUsage) return;
				this.refreshingUsage = true;
				this.usageLine.classList.add('cc-usageRow--dim');
				try {
					await this.onUsageRefresh();
				} finally {
					this.usageLine.classList.remove('cc-usageRow--dim');
					this.refreshingUsage = false;
				}
			});
		}

		_setupTooltips() {
			this.lengthTooltip = makeTooltip(
				"Approximate tokens (excludes system prompt).\nUses a generic tokenizer, may differ from Claude's count.\nBecomes invalid after context compaction.\nBar scale: 200k tokens (Claude's maximum context length, will compact before then)."
			);
			setupTooltip(
				this.lengthGroup,
				this.lengthTooltip,
				{ topOffset: 8 }
			);

			setupTooltip(
				this.cachedDisplay,
				makeTooltip("Messages sent while cached are significantly cheaper."),
				{ topOffset: 8 }
			);

			this.sessionTooltip = makeTooltip("5-hour session window.\nThe bar shows your usage.\nThe line marks where you are in the window.");
			setupTooltip(this.sessionGroup, this.sessionTooltip, { topOffset: 8 });

			this.weeklyTooltip = makeTooltip("7-day usage window.\nThe bar shows your usage.\nThe line marks where you are in the window.");
			setupTooltip(this.weeklyGroup, this.weeklyTooltip, { topOffset: 8 });
		}

		attach() {
			this.attachHeader();
			this.attachUsageLine();
			this.refreshProgressChrome();
		}

		_findHeaderAnchor() {
			// Newer layout: title <h2> inside chat-header, followed by a chevron menu button.
			const title = document.querySelector(`${CC.DOM.CHAT_HEADER} h2`);
			if (title) {
				const next = title.nextElementSibling;
				if (next && next.tagName === 'BUTTON' && next.hasAttribute('aria-haspopup')) return next;
				return title;
			}
			// Older layout.
			const chatMenu = document.querySelector('[data-testid="chat-menu-trigger"]');
			if (!chatMenu) return null;
			return chatMenu.closest(CC.DOM.CHAT_PROJECT_WRAPPER) || chatMenu.parentElement;
		}

		attachHeader() {
			const anchor = this._findHeaderAnchor();
			if (!anchor) return;
			if (anchor.nextElementSibling !== this.headerContainer) {
				anchor.after(this.headerContainer);
			}
			this._renderHeader();
			this.refreshProgressChrome();
		}

		attachUsageLine() {
			if (!this.usageLine) return;
			const modelSelector = document.querySelector(CC.DOM.MODEL_SELECTOR_DROPDOWN);
			if (!modelSelector) return;
			const gridContainer = modelSelector.closest('[data-testid="chat-input-grid-container"]');
			const gridArea = modelSelector.closest('[data-testid="chat-input-grid-area"]');
			const findToolbarRow = (el, stopAt) => {
				let cur = el;
				while (cur && cur !== document.body) {
					if (stopAt && cur === stopAt) break;
					if (cur !== el && cur.nodeType === 1) {
						const style = window.getComputedStyle(cur);
						if (style.display === 'flex' && style.flexDirection === 'row') {
							const buttons = cur.querySelectorAll('button').length;
							if (buttons > 1) return cur;
						}
					}
					cur = cur.parentElement;
				}
				return null;
			};

			// Newer layout (late 2026): the model selector sits *below* the input box.
			// Put the usage line back inside the rounded input box, after the last inner
			// child that holds the text input or the "+" toolbar.
			const findInsideComposerBox = () => {
				const input = document.querySelector(CC.DOM.CHAT_INPUT);
				if (!input) return null;
				const attach = document.querySelector(CC.DOM.CHAT_INPUT_ATTACH);
				// The rounded box is the highest ancestor of the input that does not hold
				// the model selector. Do not rely on FIELDSET depth: claude.ai added extra
				// wrapper divs (Dec 2026), and the fieldset now holds the selector too.
				let box = input;
				while (box.parentElement && box.parentElement !== document.body && !box.parentElement.contains(modelSelector)) {
					box = box.parentElement;
				}
				if (!box.parentElement || box.parentElement === document.body) return null;
				// Old layout had the model selector inside the box: let the legacy logic handle it.
				if (box === input || !box.closest('fieldset')) return null;
				const inner = Array.from(box.children).find((k) => k.contains(input));
				if (!inner) return null;
				let last = null;
				for (const k of inner.children) {
					if (k === this.usageLine) continue;
					if (k.contains(input) || (attach && k.contains(attach))) last = k;
				}
				return last;
			};

			const toolbarRow =
				findInsideComposerBox() ||
				(gridContainer ? findToolbarRow(modelSelector, gridArea || gridContainer) : null) ||
				findToolbarRow(modelSelector) ||
				modelSelector.parentElement?.parentElement?.parentElement;
			if (!toolbarRow) return;
			if (toolbarRow.nextElementSibling !== this.usageLine) {
				toolbarRow.after(this.usageLine);
				this.refreshProgressChrome();
			}
			this._fitUsageLine();
		}

		// Keep the usage text clear of the send button when it overlaps the row.
		_fitUsageLine() {
			const line = this.usageLine;
			if (!line || !line.isConnected || line.classList.contains('cc-hidden')) return;
			// Any button at the right end of the row counts, not only Send: while a
			// reply streams, claude.ai swaps Send for a Stop button with another testid.
			const scope = line.closest('fieldset') || line.parentElement;
			const buttons = scope
				? Array.from(scope.querySelectorAll('button')).filter((b) => !line.contains(b))
				: [];
			const fitPad = () => {
				line.style.paddingRight = '';
				if (!buttons.length) return;
				const lr = line.getBoundingClientRect();
				const mid = lr.left + lr.width / 2;
				// Ignore the padding added under the row for the compact toolbar.
				const lrBottom = lr.bottom - toolbarPad;
				let left = Infinity;
				for (const b of buttons) {
					const br = b.getBoundingClientRect();
					const overlaps =
						br.width > 0 && br.left < lr.right && br.right > lr.left && br.top < lrBottom && br.bottom > lr.top;
					// Right half only: a button on the left must not squash the whole row.
					if (overlaps && br.left + br.width / 2 > mid) left = Math.min(left, br.left);
				}
				if (left !== Infinity) line.style.paddingRight = `${Math.ceil(lr.right - left + 6)}px`;
			};

			// Compact layout (Dec 2026): "+" and the mic/Send group are absolutely
			// positioned at the bottom of the row's parent, so they land on top of
			// the row. Pad the row's bottom so the parent grows and the buttons drop
			// to their own line below it. Padding, not margin: a bottom margin
			// collapses through the parent and leaves the buttons where they were.
			// The padded area lets clicks through to the buttons (see styles.css).
			const attach = document.querySelector(CC.DOM.CHAT_INPUT_ATTACH);
			let toolbarPad = 0;
			const attachOverlap = () => {
				if (!attach || line.contains(attach)) return 0;
				const a = attach.getBoundingClientRect();
				const l = line.getBoundingClientRect();
				const hit = a.width > 0 && a.left < l.right && a.right > l.left && a.top < l.bottom && a.bottom > l.top;
				return hit ? l.bottom - a.top : 0;
			};
			const clearToolbar = () => {
				line.style.paddingBottom = '';
				line.classList.remove('cc-usageRow--clearToolbar');
				toolbarPad = 0;
				const overlap = attachOverlap();
				if (overlap <= 0) return;
				const base = parseFloat(getComputedStyle(line).paddingBottom) || 0;
				toolbarPad = Math.ceil(overlap + 6);
				line.style.paddingBottom = `${base + toolbarPad}px`;
				line.classList.add('cc-usageRow--clearToolbar');
			};

			// Try one line first. If Weekly would wrap, switch to an aligned
			// two-line grid (text column + bar column) instead of a ragged wrap.
			line.classList.remove('cc-usageRow--stacked');
			clearToolbar();
			fitPad();
			const hasWeekly = this.weeklyUsageSpan && !this.weeklyUsageSpan.classList.contains('cc-hidden');
			const wrapped =
				hasWeekly && this.weeklyGroup && this.sessionGroup &&
				this.weeklyGroup.offsetTop > this.sessionGroup.offsetTop + 2;
			if (wrapped) {
				line.classList.add('cc-usageRow--stacked');
				clearToolbar();
				fitPad();
			}

			// The gap scene has its own class, changed only when the layout really
			// changes. clearToolbar() drops and re-adds --clearToolbar every tick, and
			// the forced layout in between hid the scene, restarting every animation
			// each second (the mascot never got far). toggle() to the same state is a no-op.
			line.classList.toggle('cc-usageRow--deco', toolbarPad > 0);
		}

		setPendingCache(pending) {
			this.pendingCache = pending;
			if (this.cacheTimeSpan) {
				if (pending) {
					this.cacheTimeSpan.style.color = '';
				} else {
					const { boldColor } = this.getProgressChrome();
					this.cacheTimeSpan.style.color = boldColor;
				}
			}
		}

		setConversationMetrics({ totalTokens, cachedUntil } = {}) {
			this.pendingCache = false;

			if (typeof totalTokens !== 'number') {
				this.lengthDisplay.textContent = '';
				this.cachedDisplay.textContent = '';
				this.lastCachedUntilMs = null;
				this._renderHeader();
				return;
			}

			const pct = Math.max(0, Math.min(100, (totalTokens / CC.CONST.CONTEXT_LIMIT_TOKENS) * 100));
			this.lengthDisplay.textContent = `~${totalTokens.toLocaleString()} tokens`;

			// Mini bar (hide when full - context is definitely compacted by then)
			const isFull = pct >= 99.5;
			if (isFull) {
				this.lengthDisplay.style.opacity = '0.5';
				this.lengthBar = null;
				this.lengthGroup.replaceChildren(this.lengthDisplay);
				if (this.lengthTooltip) {
					this.lengthTooltip.textContent =
						"Approximate tokens (excludes system prompt).\nUses a generic tokenizer, may differ from Claude's count.\nThis count is invalid after compaction.";
				}
			} else {
				this.lengthDisplay.style.opacity = '';
				const bar = document.createElement('div');
				bar.className = 'cc-bar cc-bar--mini';
				this.lengthBar = bar;
				const fill = document.createElement('div');
				fill.className = 'cc-bar__fill';
				fill.style.width = `${pct}%`;
				bar.appendChild(fill);
				this.refreshProgressChrome();

				const barContainer = document.createElement('span');
				barContainer.className = 'inline-flex items-center';
				barContainer.appendChild(bar);

				this.lengthGroup.replaceChildren(this.lengthDisplay, document.createTextNode('\u00A0\u00A0'), barContainer);
			}

			// Cache timer
			const now = Date.now();
			if (typeof cachedUntil === 'number' && cachedUntil > now) {
				this.lastCachedUntilMs = cachedUntil;
				const secondsLeft = Math.max(0, Math.ceil((cachedUntil - now) / 1000));
				const { boldColor } = this.getProgressChrome();
				this.cacheTimeSpan = Object.assign(document.createElement('span'), {
					className: 'cc-cacheTime',
					textContent: formatSeconds(secondsLeft)
				});
				this.cacheTimeSpan.style.color = boldColor;
				this.cachedDisplay.replaceChildren(document.createTextNode('cached for\u00A0'), this.cacheTimeSpan);
			} else {
				this.lastCachedUntilMs = null;
				this.cacheTimeSpan = null;
				this.cachedDisplay.textContent = '';
			}

			this._renderHeader();
		}

		_renderHeader() {
			this.headerContainer.replaceChildren();

			const hasTokens = !!this.lengthDisplay.textContent;
			const hasCache = !!this.cachedDisplay.textContent;

			if (!hasTokens) return;

			if (hasCache) {
				const gap = this.lengthBar ? '\u00A0\u00A0' : '\u00A0';
				this.headerDisplay.replaceChildren(
					this.lengthGroup,
					document.createTextNode(gap),
					this.cachedDisplay
				);
			} else {
				this.headerDisplay.replaceChildren(this.lengthGroup);
			}

			this.headerContainer.appendChild(this.headerDisplay);
		}

		setUsage(usage) {
			this.refreshProgressChrome();
			const session = usage?.five_hour || null;
			const weekly = usage?.seven_day || null;
			const hasAnyUsage =
				!!(session && typeof session.utilization === 'number') || !!(weekly && typeof weekly.utilization === 'number');
			this.usageLine?.classList.toggle('cc-hidden', !hasAnyUsage);

			if (session && typeof session.utilization === 'number') {
				const rawPct = session.utilization;
				this.sessionPct = rawPct;
				this.sessionResetMs = session.resets_at ? Date.parse(session.resets_at) : null;
				this.sessionWindowStartMs = this.sessionResetMs ? this.sessionResetMs - 5 * 60 * 60 * 1000 : null;

				const width = Math.max(0, Math.min(100, rawPct));
				this.sessionBarFill.style.width = `${width}%`;
				this.sessionBarFill.classList.toggle('cc-warn', width >= 90);
				this.sessionBarFill.classList.toggle('cc-full', width >= 99.5);
			} else {
				this.sessionPct = null;
				this.sessionUsageSpan.textContent = '';
				this.sessionBarFill.style.width = '0%';
				this.sessionBarFill.classList.remove('cc-warn', 'cc-full');
				this.sessionResetMs = null;
				this.sessionWindowStartMs = null;
			}

			const hasWeekly = weekly && typeof weekly.utilization === 'number';
			this.weeklyGroup?.classList.toggle('cc-hidden', !hasWeekly);
			this.sessionGroup?.classList.toggle('cc-usageGroup--single', !hasWeekly);

			if (hasWeekly) {
				this.weeklyUsageSpan.classList.remove('cc-hidden');
				this.weeklyBar.classList.remove('cc-hidden');

				const rawPct = weekly.utilization;
				this.weeklyPct = rawPct;
				this.weeklyResetMs = weekly.resets_at ? Date.parse(weekly.resets_at) : null;
				this.weeklyWindowStartMs = this.weeklyResetMs ? this.weeklyResetMs - 7 * 24 * 60 * 60 * 1000 : null;

				const width = Math.max(0, Math.min(100, rawPct));
				this.weeklyBarFill.style.width = `${width}%`;
				this.weeklyBarFill.classList.toggle('cc-warn', width >= 90);
				this.weeklyBarFill.classList.toggle('cc-full', width >= 99.5);
			} else {
				this.weeklyPct = null;
				this.weeklyUsageSpan.classList.add('cc-hidden');
				this.weeklyBar.classList.add('cc-hidden');
				this.weeklyResetMs = null;
				this.weeklyWindowStartMs = null;
				this.weeklyBarFill.classList.remove('cc-warn', 'cc-full');
			}

			this._updateDecoMood();
			this._updateMarkers();
			this._renderUsageTexts();
		}

		// Rebuild "Session: 2% · resets in 4h 37m · on track" (+ bar colour + tooltip) for both windows.
		_renderUsageTexts() {
			const now = Date.now();
			const render = (label, pct, startMs, resetMs, span, fill, tooltip, windowName) => {
				if (!span || typeof pct !== 'number') return;
				const shown = Math.round(pct * 10) / 10;
				const resetText = resetMs ? ` · resets in ${formatResetCountdown(resetMs)}` : '';
				const pace = computePace(pct, startMs, resetMs, now);

				// Pace is shown by bar colour only; the wording lives in the tooltip.
				span.textContent = `${label}: ${shown}%${resetText}`;

				if (fill) {
					fill.classList.toggle('cc-pace--ok', pace?.level === 'ok');
					fill.classList.toggle('cc-pace--warn', pace?.level === 'warn');
					fill.classList.toggle('cc-pace--bad', pace?.level === 'bad');
				}

				if (tooltip) {
					const lines = [windowName];
					if (pace) {
						lines.push(`Used ${shown}% · ${Math.round(pace.elapsedPct)}% of the time gone`);
						lines.push(PACE_HINT[pace.key]);
					}
					lines.push('Bar = usage. Thin line = time gone.');
					tooltip.textContent = lines.join('\n');
				}
			};

			render('Session', this.sessionPct, this.sessionWindowStartMs, this.sessionResetMs,
				this.sessionUsageSpan, this.sessionBarFill, this.sessionTooltip, '5-hour session window');
			render('Weekly', this.weeklyPct, this.weeklyWindowStartMs, this.weeklyResetMs,
				this.weeklyUsageSpan, this.weeklyBarFill, this.weeklyTooltip, '7-day usage window');
		}

		_updateMarkers() {
			const now = Date.now();

			if (this.sessionMarker && this.sessionWindowStartMs && this.sessionResetMs) {
				const total = this.sessionResetMs - this.sessionWindowStartMs;
				const elapsed = Math.max(0, Math.min(total, now - this.sessionWindowStartMs));
				const ratio = total > 0 ? elapsed / total : 0;
				const pct = Math.max(0, Math.min(100, ratio * 100));
				this.sessionMarker.classList.remove('cc-hidden');
				this.sessionMarker.style.left = `${pct}%`;
			} else if (this.sessionMarker) {
				this.sessionMarker.classList.add('cc-hidden');
			}

			if (this.weeklyMarker && this.weeklyWindowStartMs && this.weeklyResetMs) {
				const total = this.weeklyResetMs - this.weeklyWindowStartMs;
				const elapsed = Math.max(0, Math.min(total, now - this.weeklyWindowStartMs));
				const ratio = total > 0 ? elapsed / total : 0;
				const pct = Math.max(0, Math.min(100, ratio * 100));
				this.weeklyMarker.classList.remove('cc-hidden');
				this.weeklyMarker.style.left = `${pct}%`;
			} else if (this.weeklyMarker) {
				this.weeklyMarker.classList.add('cc-hidden');
			}
		}

		tick() {
			// Cache countdown
			const now = Date.now();
			if (this.lastCachedUntilMs && this.lastCachedUntilMs > now) {
				const secondsLeft = Math.max(0, Math.ceil((this.lastCachedUntilMs - now) / 1000));
				if (this.cacheTimeSpan) {
					this.cacheTimeSpan.textContent = formatSeconds(secondsLeft);
				}
			} else if (this.lastCachedUntilMs && this.lastCachedUntilMs <= now) {
				this.lastCachedUntilMs = null;
				this.cacheTimeSpan = null;
				this.pendingCache = false;
				this.cachedDisplay.textContent = '';
				this._renderHeader();
			}

			// Reset countdown text, pace status + time markers
			this._renderUsageTexts();
			this._updateMarkers();

			// Self-heal placement: claude.ai renders the model selector before the input box,
			// so the first attach can land in the fallback spot. Re-check every tick.
			if (this.usageLine && document.querySelector(CC.DOM.MODEL_SELECTOR_DROPDOWN)) {
				this.attachUsageLine();
			} else {
				this._fitUsageLine();
			}
		}
	}

	CC.ui = {
		CounterUI
	};
})();
