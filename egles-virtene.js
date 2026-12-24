/*
 * Egļu virtene ar siltām lampiņām, čiekuriem un sarkanām ogām
 * uz portfolio kartītēm (.card). Katrā lapas ielādē izkārtota citādi.
 *
 * Lietošana: pirms </body> pievieno
 *     <script src="egles-virtene.js" defer></script>
 */
(function () {
    'use strict';

    /* ===== Iestatījumi – droši maini ===== */
    var CFG = {
        selector: '.card',   // uz kā likt virteni
        margin: 18,          // cik virtene drīkst izcelties ārpus kartītes (px)
        lightGap: 34         // vidējais attālums starp lampiņām (px)
    };
    var GROUPS = [           // adatu krāsas: tumšākās zemāk, gaišākās virspusē
        { c: '#0a3622', w: 2.2, p: 0.30 },
        { c: '#12603a', w: 2.0, p: 0.25 },
        { c: '#18743f', w: 2.0, p: 0.20 },
        { c: '#27934f', w: 1.9, p: 0.15 },
        { c: '#8db04a', w: 1.7, p: 0.10 }    // dzeltenzaļie dzinumi
    ];

    /* ===== palīgfunkcijas ===== */
    var seed = (Math.random() * 4294967296) >>> 0;
    function prng(a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function f(n) { return Math.round(n * 10) / 10; }
    function rad(d) { return d * Math.PI / 180; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function catmull(pts, per) {                       // gluda līkne caur kontrolpunktiem
        var out = [];
        for (var i = 0; i < pts.length - 1; i++) {
            var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
            for (var k = 0; k < per; k++) {
                var t = k / per, t2 = t * t, t3 = t2 * t, pt = [];
                for (var d = 0; d < 2; d++) {
                    pt.push(0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 +
                                   (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3));
                }
                out.push(pt);
            }
        }
        out.push(pts[pts.length - 1]);
        return out;
    }
    function resample(poly, step) {                    // vienādi atstarpes punkti pa līknes garumu
        var res = [poly[0]], prev = poly[0], need = step;
        for (var i = 1; i < poly.length; i++) {
            var cur = poly[i], dx = cur[0] - prev[0], dy = cur[1] - prev[1], d = Math.sqrt(dx * dx + dy * dy);
            while (d >= need) {
                var r = need / d;
                prev = [prev[0] + dx * r, prev[1] + dy * r];
                res.push(prev);
                dx = cur[0] - prev[0]; dy = cur[1] - prev[1]; d = Math.sqrt(dx * dx + dy * dy); need = step;
            }
            need -= d; prev = cur;
        }
        return res;
    }

    /* ===== dekori ===== */
    function cone(x, y, deg) {
        return '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(deg) + ')">' +
            '<ellipse rx="6.5" ry="10" fill="#6e4224"/>' +
            '<path d="M-5 -5l2.5 3l2.5-3l2.5 3l2.5-3M-6 0l3 3.2l3-3.2l3 3.2l3-3.2M-5 5l2.5 3l2.5-3l2.5 3l2.5-3" ' +
            'stroke="#b07a46" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<ellipse cx="-2.2" cy="-4" rx="2" ry="4.5" fill="#fff" opacity=".13"/></g>';
    }
    function berries(x, y, rnd) {
        var h = '', n = 3 + Math.floor(rnd() * 2), i, pts = [];
        for (i = 0; i < n; i++) {
            var a = rnd() * Math.PI * 2, d = 3 + rnd() * 5;
            pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d - 2]);
        }
        for (i = 0; i < n; i++) {
            h += '<path d="M' + f(x) + ' ' + f(y) + 'L' + f(pts[i][0]) + ' ' + f(pts[i][1]) + '" stroke="#5a1d1d" stroke-width="1" fill="none"/>';
        }
        for (i = 0; i < n; i++) {
            var r = 3.2 + rnd() * 0.8;
            h += '<circle cx="' + f(pts[i][0]) + '" cy="' + f(pts[i][1]) + '" r="' + f(r) + '" fill="#d2232d"/>' +
                 '<circle cx="' + f(pts[i][0] - 1.1) + '" cy="' + f(pts[i][1] - 1.2) + '" r="1" fill="#fff" opacity=".8"/>';
        }
        return h;
    }

    /* ===== viena virtene ===== */
    function build(W, rnd) {
        var m = CFG.margin, i, k;

        // malās nokarenās virtenes daļas (vismaz viena ir pietiekami gara)
        var dl = rnd() < 0.2 ? 0 : 35 + rnd() * 55, dr = rnd() < 0.2 ? 0 : 35 + rnd() * 55;
        if (Math.max(dl, dr) < 40) { if (rnd() < 0.5) dl = 60 + rnd() * 30; else dr = 60 + rnd() * 30; }
        var sag = 4 + rnd() * 6;

        var ctrl = [];
        if (dl > 0) ctrl.push([1 + rnd() * 2, dl], [rnd() * 2, dl * 0.55]);
        ctrl.push([1, 24], [6, 9], [20, 3]);
        var n = 5;
        for (i = 1; i <= n; i++) {
            var u = i / (n + 1);
            ctrl.push([20 + u * (W - 40), 3 + sag * Math.sin(Math.PI * u) + (rnd() - 0.5) * 3]);
        }
        ctrl.push([W - 20, 3], [W - 6, 9], [W - 1, 24]);
        if (dr > 0) ctrl.push([W - rnd() * 2, dr * 0.55], [W - 1 - rnd() * 2, dr]);

        ctrl = ctrl.map(function (p) { return [p[0] + m, p[1] + m]; });
        var sp = resample(catmull(ctrl, 12), 2.4);
        var N = sp.length;
        function taper(i) { return clamp(Math.min(i, N - 1 - i) * 2.4 / 45, 0, 1) * 0.7 + 0.3; }
        function phiAt(i) {
            var a = sp[Math.max(0, i - 1)], b = sp[Math.min(N - 1, i + 1)];
            return Math.atan2(b[1] - a[1], b[0] - a[0]);
        }

        // adatas
        var paths = GROUPS.map(function () { return []; });
        for (i = 0; i < N; i++) {
            var p = sp[i], phi = phiAt(i), tp = taper(i);
            var nx = -Math.sin(phi), ny = Math.cos(phi);
            for (k = 0; k < 8; k++) {
                var s = rnd() < 0.5 ? -1 : 1;
                var spread = rnd() < 0.8 ? 12 + rnd() * 65 : 80 + rnd() * 40;
                var ang = phi + s * rad(spread) + (rnd() < 0.15 ? Math.PI : 0);
                var off = (rnd() - 0.5) * 9 * tp;
                var len = (7 + rnd() * 9) * (0.55 + 0.45 * tp);
                var r = rnd(), g = 0, acc = GROUPS[0].p;
                while (r > acc && g < GROUPS.length - 1) { g++; acc += GROUPS[g].p; }
                paths[g].push('M' + f(p[0] + nx * off) + ' ' + f(p[1] + ny * off) + 'l' + f(Math.cos(ang) * len) + ' ' + f(Math.sin(ang) * len));
            }
        }

        // serde (pamats), ēna
        var core = 'M' + sp.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join('L');
        var svg = '<path d="' + core + '" transform="translate(0 3)" stroke="rgba(0,0,0,.30)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
                  '<path d="' + core + '" stroke="#0b3e26" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
        GROUPS.forEach(function (gr, gi) {
            if (paths[gi].length) {
                svg += '<path d="' + paths[gi].join('') + '" stroke="' + gr.c + '" stroke-width="' + gr.w + '" stroke-linecap="round" fill="none"/>';
            }
        });

        function spot(minGap, taken) {                      // brīva vieta uz virtenes
            for (var t = 0; t < 20; t++) {
                var idx = Math.round(N * (0.12 + rnd() * 0.76));
                if (taken.every(function (j) { return Math.abs(j - idx) > minGap; })) { taken.push(idx); return idx; }
            }
            return -1;
        }
        var taken = [], idx, p2, ph;

        // čiekuri
        var cones = 1 + (rnd() < 0.5 ? 1 : 0);
        for (i = 0; i < cones; i++) {
            idx = spot(N * 0.18, taken); if (idx < 0) continue;
            p2 = sp[idx]; ph = phiAt(idx);
            svg += cone(p2[0] - Math.sin(ph) * 2, p2[1] + Math.cos(ph) * 2, ph * 180 / Math.PI + (rnd() - 0.5) * 50);
        }
        // ogu čupiņas
        var bcount = 2 + Math.floor(rnd() * 2);
        for (i = 0; i < bcount; i++) {
            idx = spot(N * 0.12, taken); if (idx < 0) continue;
            p2 = sp[idx];
            svg += berries(p2[0], p2[1] + 2, rnd);
        }

        // lampiņas (DOM elementi, lai mirgošana būtu viegla), un dzeltenīgas adatas ap tām
        var lights = '', lcount = Math.max(6, Math.round(N * 2.4 / CFG.lightGap)), halo = [];
        for (i = 0; i < lcount; i++) {
            idx = clamp(Math.round((i + 0.5 + (rnd() - 0.5) * 0.7) * N / lcount), 3, N - 4);
            p2 = sp[idx]; ph = phiAt(idx);
            var o = (rnd() - 0.5) * 8;
            var lx = p2[0] - Math.sin(ph) * o, ly = p2[1] + Math.cos(ph) * o;
            for (k = 0; k < 6; k++) {
                var a = ph + (rnd() - 0.5) * 2 * rad(105), l = 6 + rnd() * 5;
                halo.push('M' + f(lx) + ' ' + f(ly) + 'l' + f(Math.cos(a) * l) + ' ' + f(Math.sin(a) * l));
            }
            lights += '<i class="egl-lt" style="left:' + f(lx) + 'px;top:' + f(ly) + 'px;animation-duration:' +
                      (1.6 + rnd() * 1.8).toFixed(2) + 's;animation-delay:-' + (rnd() * 4).toFixed(2) + 's"></i>';
        }
        svg += '<path d="' + halo.join('') + '" stroke="#e9e08a" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round" fill="none"/>';

        var SW = W + 2 * m, SH = Math.ceil(m + Math.max(dl, dr, 24) + 26);
        return {
            w: SW, h: SH,
            html: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + SW + ' ' + SH + '" width="' + SW + '" height="' + SH +
                  '" aria-hidden="true">' + svg + '</svg>' + lights
        };
    }

    /* ===== montāža ===== */
    function mount() {
        var st = document.createElement('style');
        st.textContent =
            '.egl-garland{position:absolute;pointer-events:none;z-index:6;transform:translateZ(2px)}' +
            '.egl-garland svg{display:block;overflow:visible}' +
            '.egl-lt{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;' +
            'background:radial-gradient(circle,#fffbe0 0,#fff2b0 12%,#ffd877 24%,rgba(255,184,74,.55) 42%,rgba(255,154,46,0) 70%);' +
            'animation:eglTwk ease-in-out infinite}' +
            '@keyframes eglTwk{0%,100%{opacity:.5}50%{opacity:1}}' +
            '@media (prefers-reduced-motion:reduce){.egl-lt{animation:none}}';
        document.head.appendChild(st);

        var cards = document.querySelectorAll(CFG.selector);
        Array.prototype.forEach.call(cards, function (card, idx) {
            var host = document.createElement('div');
            host.className = 'egl-garland';
            host.setAttribute('aria-hidden', 'true');
            host.style.left = host.style.top = (-CFG.margin) + 'px';
            card.appendChild(host);

            var lastW = 0;
            function render() {
                var W = card.offsetWidth;
                if (!W) return;
                lastW = W;
                var res = build(W, prng(seed + idx * 7919));      // tas pats raksts, ja mainās tikai platums
                host.style.width = res.w + 'px';
                host.style.height = res.h + 'px';
                host.innerHTML = res.html;
            }
            render();
            if (window.ResizeObserver) {
                var t = null;
                new ResizeObserver(function () {
                    clearTimeout(t);
                    t = setTimeout(function () { if (Math.abs(card.offsetWidth - lastW) > 20) render(); }, 200);
                }).observe(card);
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
})();
