/* ==========================================================================
   MOTION — tyler-kung.com
   --------------------------------------------------------------------------
   Two responsibilities:
     1. The load sequence (logo draws in, then flies to the header slot)
     2. Scroll-reveal registration for the whole site

   Pages do not hand-tag elements. Reveal targets are declared in REVEAL_MAP
   below, so a new section picks up the system by matching an existing
   selector — or by adding one line here.

   Timing values are read from the CSS tokens in css/motion.css so the two
   files can never drift apart. Docs: /MOTION.md
   ========================================================================== */

(function () {
	'use strict';

	var docEl = document.documentElement;

	/* ----------------------------------------------------------------------
	   Token bridge — single source of truth stays in CSS.
	   ---------------------------------------------------------------------- */

	var cs = window.getComputedStyle(docEl);

	function ms(token, fallback) {
		var raw = cs.getPropertyValue(token).trim();
		if (!raw) return fallback;
		var n = parseFloat(raw);
		if (isNaN(n)) return fallback;
		return raw.indexOf('ms') > -1 ? n : n * 1000;
	}

	var T = {
		fast:       ms('--mo-fast', 200),
		base:       ms('--mo-base', 320),
		slow:       ms('--mo-slow', 500),
		stagger:    ms('--mo-stagger', 60),
		draw:       ms('--mo-loader-draw', 900),
		minHold:    ms('--mo-loader-min', 1100),
		maxHold:    ms('--mo-loader-max', 4000),
		hdrBloom:   ms('--mo-hdr-bloom', 1600),
		hdrDelay:   ms('--mo-hdr-bloom-delay', 240)
	};

	var reduced = window.matchMedia &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;


	/* ======================================================================
	   1. LOAD SEQUENCE
	   ====================================================================== */

	var LOGO_PATHS = [
		'M44.5123 70.7059C48.2247 69.541 52.0809 68.172 56.0001 66.6093C57.968 65.8247 59.8909 65.0156 61.7603 64.1882C62.6308 63.8028 63.4898 63.413 64.3363 63.0202C70.0572 60.3661 75.2099 57.5574 79.532 54.7792C81.0851 53.7808 82.5306 52.7862 83.8571 51.8044C87.2133 49.3205 89.8999 46.8483 91.6096 44.5234C93.2456 42.2988 94.3755 39.6592 93.383 37.17C92.3905 34.6808 89.7543 33.5428 87.0366 33.0541C84.1962 32.5434 80.5457 32.5979 76.4011 33.1047C72.0912 33.6317 67.1212 34.6641 61.7603 36.1634V29.728H44.5123V42.1303C43.3866 42.5915 42.2767 43.0603 41.1842 43.5357V41.712H37.3202V31.352H26.6802L20.4082 41.712H18.6162V48.824H20.1842V54.8773C19.4756 55.3651 18.7945 55.8509 18.1422 56.3337C14.786 58.8176 12.0994 61.2898 10.3897 63.6147C8.75371 65.8393 7.62377 68.4789 8.61627 70.9681C9.60878 73.4574 12.2449 74.5954 14.9627 75.084C17.8031 75.5947 21.4536 75.5402 25.5982 75.0334C31.0332 74.3688 37.5177 72.9006 44.5123 70.7059ZM76.3004 52.0904C78.1944 50.9092 79.9273 49.7365 81.4775 48.5892C84.6842 46.216 87.0146 44.02 88.3872 42.1536C89.8335 40.1869 89.8511 39.112 89.6675 38.6514C89.4838 38.1909 88.7315 37.423 86.3287 36.991C84.0486 36.581 80.8465 36.591 76.8866 37.0752C72.5179 37.6093 67.3679 38.7025 61.7603 40.3218V47.816L67.5843 41.712H83.0963L74.5283 50.616L76.3004 52.0904ZM44.5123 46.4618V66.508C43.6748 66.7786 42.8451 67.0386 42.0242 67.2877V63.888H37.3202V49.7048C37.9321 49.4097 38.552 49.116 39.1794 48.824H41.1842V47.9083C42.2735 47.4201 43.3834 46.9374 44.5123 46.4618ZM20.1842 59.8005V65.736L26.4323 70.888C25.985 70.9518 25.545 71.0101 25.1127 71.063C21.1528 71.5472 17.9507 71.5571 15.6705 71.1472C13.2678 70.7151 12.5155 69.9473 12.3318 69.4867C12.1482 69.0261 12.1658 67.9513 13.6121 65.9845C14.936 64.1842 17.1512 62.0773 20.1842 59.8005Z',
		'M64.3363 71V69.9787C64.7317 69.5591 65.1223 69.1339 65.5108 68.7111C67.3547 66.7037 69.1516 64.7477 71.2025 63.6833C73.7514 62.3604 77.8996 60.2074 81.5283 58.0639V71H64.3363Z'
	];

	var loader = null;
	var mark = null;
	var settled = false;   // has onReady already run
	var startedAt = 0;

	function buildLoader() {
		loader = document.createElement('div');
		loader.className = 'tk-loader';
		loader.setAttribute('role', 'presentation');
		loader.setAttribute('aria-hidden', 'true');

		mark = document.createElement('div');
		mark.className = 'tk-loader__mark';

		var svgNS = 'http://www.w3.org/2000/svg';
		var svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('viewBox', '0 0 102 102');
		svg.setAttribute('fill', 'none');
		svg.setAttribute('class', 'tk-loader__svg');

		LOGO_PATHS.forEach(function (d) {
			var p = document.createElementNS(svgNS, 'path');
			p.setAttribute('d', d);
			p.setAttribute('fill-rule', 'evenodd');
			p.setAttribute('clip-rule', 'evenodd');
			// Normalizes both paths to a length of 1 so one dash value drives both.
			p.setAttribute('pathLength', '1');
			svg.appendChild(p);
		});

		mark.appendChild(svg);
		loader.appendChild(mark);
		document.body.appendChild(loader);
	}

	function runLoader() {
		startedAt = now();

		// Mark the session so internal navigation gets the view transition
		// rather than a second logo draw.
		try { sessionStorage.setItem('tk-seen', '1'); } catch (e) { /* private mode */ }

		buildLoader();

		// Force a frame so the initial (undrawn) state is committed before the
		// draw class lands — otherwise the browser collapses both into one paint.
		requestAnimationFrame(function () {
			loader.classList.add('is-drawing');
		});

		// Beat 2 — ink fills in, tile chrome arrives.
		setTimeout(function () {
			if (!loader) return;
			loader.classList.add('is-filled');
			mark.classList.add('is-settled');
		}, reduced ? 0 : T.draw);

		if (document.readyState === 'complete') {
			onReady();
		} else {
			window.addEventListener('load', onReady);
		}
		// Failsafe: a hung image or a CDN timeout must never trap the visitor
		// behind the overlay.
		setTimeout(onReady, T.maxHold);
	}

	function now() {
		return (window.performance && performance.now) ? performance.now() : Date.now();
	}

	function onReady() {
		if (settled) return;
		settled = true;
		var elapsed = now() - startedAt;
		setTimeout(dismiss, Math.max(0, T.minHold - elapsed));
	}

	function dismiss() {
		var headerLogo = document.querySelector('.top-header-logo .box-logo');

		// Hold the real logo back with an inline style before dropping the
		// loading class, so removing the class does not pop it in early.
		if (headerLogo) headerLogo.style.opacity = '0';

		docEl.classList.remove('tk-loading');
		docEl.classList.add('tk-loaded');

		// Content is now laid out and measurable — register reveals before the
		// overlay clears so nothing is caught mid-transition.
		initReveal(true);

		// Swap to the flight curve before writing the transform, so the slower
		// dismiss timing is what the change transitions against rather than the
		// faster draw-in timing still in effect.
		loader.classList.add('is-dismissing');

		// Fly the mark onto the header slot. Pure transform against a fixed,
		// viewport-centered element.
		if (headerLogo && !reduced) {
			var r = headerLogo.getBoundingClientRect();
			if (r.width > 0 && r.height > 0) {
				var dx = (r.left + r.width / 2) - (window.innerWidth / 2);
				var dy = (r.top + r.height / 2) - (window.innerHeight / 2);
				var scale = r.width / 64;
				mark.style.transform =
					'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
			}
		}

		// Crossfade the real logo in at the midpoint of the flight. The mark
		// lands exactly on the header slot, so the swap is invisible.
		setTimeout(function () {
			if (headerLogo) headerLogo.style.opacity = '';
		}, reduced ? 0 : T.slow * 0.5);

		setTimeout(function () {
			if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
			loader = null;
			mark = null;
			// Whole sequence is done — anything that should only appear in the
			// resting state (the HDR header logo) keys off this.
			settleIn();
		}, T.slow + T.fast);
	}


	/* Marks the page as settled and runs the one-shot HDR logo bloom.
	   `tk-blooming` carries the long luminance ramp and is dropped once it has
	   played, so subsequent hover in/out uses the fast resting timing. */
	function settleIn() {
		if (docEl.classList.contains('tk-settled')) return;
		docEl.classList.add('tk-blooming');
		docEl.classList.add('tk-settled');
		setTimeout(function () {
			docEl.classList.remove('tk-blooming');
		}, T.hdrDelay + T.hdrBloom + 50);
	}


	/* ======================================================================
	   2. REVEAL
	   ====================================================================== */

	/* selector -> reveal kind ('section' = default travel, 'item', 'micro').
	   `group: true` staggers matched siblings within each shared parent. */
	var REVEAL_MAP = [
		// Homepage
		{ sel: '.full-name',                          kind: 'section' },
		{ sel: '.work-section > .col-12 > .box',      kind: 'section' },
		{ sel: '.about-section > .col-12 > .box',     kind: 'section' },
		{ sel: '.contact-section > .col-12 > .box',   kind: 'section' },
		{ sel: '.item-group .item',                   kind: 'item', group: true },

		// Case studies — :not(br) so line breaks don't consume a stagger slot
		{ sel: '.hero-splash > *:not(br)',            kind: 'item', group: true },
		{ sel: '.case-study-wrapper .section-box',    kind: 'section' }
	];

	var MAX_INITIAL_STAGGER = 6;   // caps the opening cascade at ~360ms
	var observer = null;

	/* Safe to call repeatedly. Elements already registered are skipped, so
	   pages that mount content late (the gated Chopped case study) just call
	   TKMotion.scan() again.

	   `withIntro` decides what happens to elements already on screen:
	     true  — they cascade in (use when they are still hidden behind the
	             loader, or were just mounted in this same task)
	     false — they are revealed instantly (use when the page is already
	             painted, e.g. the second page of a session, where hiding them
	             to fade them back in would read as a flash) */
	function initReveal(withIntro) {
		var targets = [];

		REVEAL_MAP.forEach(function (rule) {
			var nodes = document.querySelectorAll(rule.sel);
			var groupCounters = [];
			var groupParents = [];

			Array.prototype.forEach.call(nodes, function (el) {
				if (el.hasAttribute('data-reveal')) return;
				el.setAttribute('data-reveal', rule.kind);

				if (rule.group && el.parentNode) {
					var gi = groupParents.indexOf(el.parentNode);
					if (gi === -1) {
						groupParents.push(el.parentNode);
						groupCounters.push(0);
						gi = groupParents.length - 1;
					}
					el.style.setProperty('--mo-i', String(groupCounters[gi]));
					groupCounters[gi] += 1;
				}

				targets.push(el);
			});
		});

		if (!targets.length) return;

		// Elements already on screen are handled up front — either as the
		// opening cascade, or revealed outright. Both happen in this same task,
		// before the browser gets a chance to paint the hidden state.
		var vh = window.innerHeight;
		var introIndex = 0;
		var deferred = [];

		targets.forEach(function (el) {
			var top = el.getBoundingClientRect().top;
			var onScreen = top < vh && top > -el.offsetHeight;

			if (!onScreen) {
				deferred.push(el);
				return;
			}

			if (withIntro) {
				// Cascade in document order. This overrides group indices on
				// purpose — the arrival sequence reads better than per-group
				// timing for the first screen.
				el.style.setProperty('--mo-i', String(Math.min(introIndex, MAX_INITIAL_STAGGER)));
				introIndex += 1;
				deferred.push(el);
			} else {
				el.style.setProperty('--mo-i', '0');
				revealNow(el);
			}
		});

		targets = deferred;
		if (!targets.length) return;

		if (!('IntersectionObserver' in window)) {
			targets.forEach(revealNow);
			return;
		}

		if (!observer) {
			observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) return;
					revealNow(entry.target);
					observer.unobserve(entry.target);
				});
			}, {
				root: null,
				// Fire a little before the element is fully on screen so it is
				// already settling by the time it is comfortably in view.
				rootMargin: '0px 0px -8% 0px',
				threshold: 0
			});
		}

		targets.forEach(function (el) { observer.observe(el); });
	}

	function revealNow(el) {
		el.classList.add('is-revealed');
		// Drop the compositor hint once the element has arrived, so a long page
		// does not accumulate promoted layers.
		var delay = (parseFloat(el.style.getPropertyValue('--mo-i')) || 0) * T.stagger;
		setTimeout(function () {
			el.classList.add('is-settled');
		}, T.slow + delay + 50);
	}


	/* ======================================================================
	   BOOT
	   ====================================================================== */

	function boot() {
		if (docEl.classList.contains('tk-loading')) {
			runLoader();
		} else {
			// Second page of a session, or a page that opts out. The content is
			// already painted, so on-screen elements reveal instantly and only
			// what is below the fold gets a scroll entrance.
			docEl.classList.add('tk-loaded');
			settleIn();
			initReveal(false);
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}

	/* Public surface — for pages that inject content after load.
	   Call scan() in the same task as the DOM insertion, so the newly mounted
	   nodes cascade in rather than flashing. */
	window.TKMotion = {
		scan: function (withIntro) { initReveal(withIntro !== false); },
		tokens: T
	};
})();
