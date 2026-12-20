// EditForge: Creator Packs - shakes & effects rebuilt from YouTube tutorials, credited to their creators.
// Pro = the exact plugins each creator uses (VC Twitch, Sapphire, BCC). Without them, a stock-AE equivalent is used.
(function () {
    var C = EF.creators = {};
    var TW = "Videocopilot Twitch", BCC = "BCC_DIRECTIONALBLUR";
    var tw = function (n) { return TW + "-" + n; };

    // timing: from the playhead to the end of the selected clip (tutorials key "start of clip -> end of clip"),
    // otherwise 'Length' frames (at least minF).
    C.span = function (ctx, minF) {
        for (var i = 0; i < ctx.sel.length; i++) {
            var L = ctx.sel[i];
            if (L instanceof AVLayer && ctx.t >= L.inPoint - ctx.fd / 2 && ctx.t < L.outPoint - ctx.fd) {
                var a = Math.max(ctx.t, L.inPoint), cap = Math.max(ctx.dur, 30 * ctx.fd); // short-clip feel: decays finish within ~1s
                var e = Math.min(L.outPoint, a + cap);
                return { t0: a, t1: e, d: e - a, clipEnd: L.outPoint };
            }
        }
        var d = Math.max(ctx.dur, (minF || 12) * ctx.fd);
        return { t0: ctx.t, t1: ctx.t + d, d: d, clipEnd: ctx.t + d };
    };
    C.F = function (ctx, n) { return n * ctx.fd; };
    C.tag = function (L, who) { try { L.comment = EF.TAG + ":Creator:" + who; } catch (e) { } };
    C.carriers = function (ctx, label, who, t0, d) {
        var Ls = EF.carriers(ctx, "EF " + label + " (" + who + ")", t0, d);
        for (var i = 0; i < Ls.length; i++) C.tag(Ls[i], who);
        return Ls;
    };
    C.tile = function (L, out) { EF.fx(L, "ADBE Tile", { "Output Width": out || 200, "Output Height": out || 200, "Mirror Edges": 1 }, "EF Tile"); };
    C.pro = function (m) { return EF.usePro(m); };

    // ---- building blocks (Pro plugin or native twin) ----
    // Directional blur: amount keys + direction (0 = vertical streaks, 90 = horizontal)
    C.dirBlur = function (L, keys, dir, name) {
        if (C.pro(BCC)) {
            var p = {}; p[BCC + "-1002"] = { k: keys }; p[BCC + "-1000"] = dir;
            return EF.fx(L, BCC, p, name || "EF BCC Dir Blur");
        }
        var nk = []; for (var i = 0; i < keys.length; i++) nk.push([keys[i][0], keys[i][1] * 0.6, keys[i][2]]);
        return EF.fx(L, "ADBE Motion Blur", { "Direction": dir, "Blur Length": { k: nk } }, name || "EF Dir Blur");
    };
    // Shift (S_BlurMoCurves with reflect wrap) or Motion Tile + Transform offset with motion blur
    C.shift = function (L, ctx, axis, keys, name) {
        if (C.pro("S_BlurMoCurves")) {
            var p = { "Wrap X": 3, "Wrap Y": 3 }; p[axis === "x" ? "Shift X" : "Shift Y"] = { k: keys };
            return EF.fx(L, "S_BlurMoCurves", p, name || "EF BlurMoCurves");
        }
        if (!EF.getFx(L, "EF Tile")) C.tile(L, 300);
        var pk = [];
        for (var i = 0; i < keys.length; i++) pk.push([keys[i][0], axis === "x" ? [ctx.cx + keys[i][1], ctx.cy] : [ctx.cx, ctx.cy + keys[i][1]], keys[i][2]]);
        return EF.fx(L, "ADBE Geometry2", { "Position": { k: pk }, "#10": 0, "Shutter Angle": 360 }, name || "EF Shift");
    };
    // S_Shake (amplitude keys) or the native wiggle rig with keyed amplitude
    C.sShake = function (L, ctx, ampKeys, freq, mb) {
        if (C.pro("S_Shake")) return EF.fx(L, "S_Shake", { "Amplitude": { k: ampKeys }, "Frequency": freq, "Motion Blur": mb ? 1 : 0 }, "EF S_Shake");
        if (EF.getFx(L, "EF Amp")) return; // a native twitch rig is already shaking this layer
        EF.shake.rig(L, { amp: 1, freq: Math.min(freq, 20), rot: 1.5, zoom: 2, blur: mb ? 300 : 0, base: 3 }, { I: 1 });
        var nk = []; for (var i = 0; i < ampKeys.length; i++) nk.push([ampKeys[i][0], ampKeys[i][1] * 60 * ctx.I, ampKeys[i][2]]);
        EF.keys(EF.getFx(L, "EF Amp").property(1), nk);
        var rk = []; for (var j = 0; j < ampKeys.length; j++) rk.push([ampKeys[j][0], ampKeys[j][1] * 2.5 * ctx.I, ampKeys[j][2]]);
        EF.keys(EF.getFx(L, "EF Rot").property(1), rk);
    };
    C.flicker = function (L, amp, freq, colorAmp) {
        if (C.pro("S_Flicker")) return EF.fx(L, "S_Flicker", { "Amplitude": amp, "Rand Freq": freq, "Rand Color Amp": colorAmp || 0 }, "EF S_Flicker");
        return EF.fx(L, "ADBE Exposure2", { "Exposure": { v: 0, x: "posterizeTime(" + Math.min(freq, 30) + "); random(-1,1)*" + EF.round(amp * 2.2, 3) } }, "EF Flicker");
    };
    // VC Twitch (Pro) or native twitch rig. ampKeys in Twitch "Amount" units (0..200)
    C.twitch = function (L, ctx, ampKeys, o) {
        if (C.pro(TW)) {
            var p = {};
            p[tw("0002")] = { k: ampKeys }; p[tw("0001")] = o.speed;
            p[tw("0007")] = o.blur ? 1 : 0; p[tw("0004")] = o.color ? 1 : 0; p[tw("0005")] = o.light ? 1 : 0; p[tw("0008")] = o.slide ? 1 : 0;
            if (o.slideAmount !== undefined) p[tw("0045")] = o.slideAmount;
            if (o.slideTw !== undefined) p[tw("0046")] = o.slideTw;
            if (o.slideDir !== undefined) p[tw("0049")] = o.slideDir;
            if (o.slideSeed !== undefined) p[tw("0050")] = o.slideSeed;
            if (o.blurAmount !== undefined) p[tw("0034")] = o.blurAmount;
            if (o.lightAmount !== undefined) p[tw("0024")] = o.lightAmount;
            return EF.fx(L, TW, p, "EF Twitch");
        }
        EF.shake.rig(L, { amp: 1, freq: 10, rot: 2, zoom: 5, twitch: 15, blur: 0, base: 4, rgb: o.color ? 14 : 0 }, { I: 1 });
        var nk = []; for (var i = 0; i < ampKeys.length; i++) nk.push([ampKeys[i][0], ampKeys[i][1] * 0.35 * (((o.slideAmount || 50) + 30) / 60) * ctx.I, ampKeys[i][2]]);
        EF.keys(EF.getFx(L, "EF Amp").property(1), nk);
        if (o.light) EF.fx(L, "ADBE Exposure2", { "Exposure": { v: 0, x: "posterizeTime(15); var a=effect('EF Amp')('Slider'); random(0,1)*a/60" } }, "EF Twitch Light");
    };

    // easing shorthands (per key: [outgoing influence, incoming influence])
    var FAST = [6, 33], DECAY = [33, 85], EASY = [33, 33];

    var tab = { id: "creators", label: "Creator Packs", items: [], groups: [] };
    function group(who, src, list) {
        var g = { who: who, src: src, items: [] };
        for (var i = 0; i < list.length; i++) {
            var it = list[i], id = it[0];
            (function (it) {
                EF.reg(id, it[1] + " · " + who, it[2] + "\nRecipe from " + who + "'s tutorial “" + src + "”." + (it[4] ? "\nPro uses: " + it[4] + "." : ""), function (ctx) {
                    var r = it[3](ctx);
                    return (typeof r === "string" ? r + " – " : "") + "by " + who;
                }, { creator: who });
            })(it);
            g.items.push(id); tab.items.push(id);
        }
        tab.groups.push(g);
    }

    // ------------------------------------------------------------------ MJ7 Aep
    group("MJ7 Aep", "How To Make A Hard Shake Effect", [
        ["cr_mj7_hard", "Hard Shake", "Twitch 200→0 over 15f + S_Shake 0.8→0 + directional blur 200→0 + S_Flicker. Playhead at the start of the clip.", function (ctx) {
            var s = C.span(ctx, 20), t0 = s.t0, t15 = t0 + C.F(ctx, 15), I = ctx.I;
            var Ls = C.carriers(ctx, "Hard Shake", "MJ7 Aep", t0, s.d);
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i];
                C.twitch(L, ctx, [[t0, 200 * I, FAST], [t15, 0, DECAY]], { speed: 100, blur: 1, color: 1, light: 1, slide: 1, slideAmount: 100, slideTw: 0.6, slideDir: 1, slideSeed: 400 });
                C.sShake(L, ctx, [[t0, 0.8 * I, EASY], [s.t1, 0, EASY]], 6, true);
                C.dirBlur(L, [[t0, 200 * I, FAST], [s.t1, 0, DECAY]], 5);
                C.flicker(L, 0.16, 40, 0.2);
            }
        }, "VC Twitch, S_Shake, BCC Directional Blur, S_Flicker"]
    ]);

    // ------------------------------------------------------------------ rdylt09
    function rdyltXY(axis, ctx) {
        var s = C.span(ctx, 30), t0 = s.t0, f = function (n) { return t0 + C.F(ctx, n); }, I = ctx.I, sgn = 1;
        var Ls = C.carriers(ctx, (axis === "x" ? "X" : "Y") + " Shake", "rdylt09", t0, s.clipEnd - t0);
        var k = axis === "x" ? [[t0, -500 * I, EASY], [f(5), 180 * I, EASY], [f(10), -50 * I, EASY], [f(20), 0, EASY]]
                             : [[t0, -500 * I, EASY], [f(5), 50 * I, EASY], [f(10), -30 * I, EASY], [f(20), 0, EASY]];
        var dir = axis === "x" ? 90 : 0;
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i];
            C.shift(L, ctx, axis, k, "EF Shake In");
            C.dirBlur(L, [[t0, 150 * I, FAST], [s.t1, 0, DECAY]], dir, "EF Blur In");
            // "shake-out": the secret smooth exit into the next clip
            if (s.clipEnd - t0 > C.F(ctx, 30)) {
                var ce = s.clipEnd - ctx.fd, e0 = ce - C.F(ctx, 10), e1 = ce - C.F(ctx, 5);
                C.shift(L, ctx, axis, [[e0, 0, EASY], [e1, -50 * I, EASY], [ce, 100 * I, [33, 6]]], "EF Shake Out");
                C.dirBlur(L, [[e0, 0, [85, 33]], [ce, 100 * I, [33, 6]]], dir, "EF Blur Out");
            }
        }
        return "with shake-out at the clip end";
    }
    group("rdylt09", "3 Viral Shake Effects / 7 Popular TikTok Effects", [
        ["cr_rd_twitch", "Twitch Shake", "Twitch 175→0 in the first third + S_Shake 1→0 + directional blur 150→0.", function (ctx) {
            var s = C.span(ctx, 30), t0 = s.t0, I = ctx.I, third = t0 + s.d / 3;
            var Ls = C.carriers(ctx, "Twitch Shake", "rdylt09", t0, s.d);
            for (var i = 0; i < Ls.length; i++) {
                C.twitch(Ls[i], ctx, [[t0, 175 * I, FAST], [third, 0, DECAY]], { speed: 80, blur: 1, color: 1, light: 1, slide: 1, slideAmount: 100, slideTw: 0.5, slideSeed: 350 });
                C.sShake(Ls[i], ctx, [[t0, 1 * I, EASY], [s.t1, 0, EASY]], 5, true);
                C.dirBlur(Ls[i], [[t0, 150 * I, FAST], [s.t1, 0, DECAY]], 0);
            }
        }, "VC Twitch, S_Shake, BCC Directional Blur"],
        ["cr_rd_y", "Smooth Y Shake", "Drops in from the top (-500 → 50 → -30 → 0) with vertical blur and a shake-out.", function (ctx) { return rdyltXY("y", ctx); }, "S_BlurMoCurves, BCC Directional Blur"],
        ["cr_rd_x", "X Shake", "Slides in from the left (-500 → 180 → -50 → 0) with horizontal blur and a shake-out.", function (ctx) { return rdyltXY("x", ctx); }, "S_BlurMoCurves, BCC Directional Blur"],
        ["cr_rd_zoom", "Clip Zoom-In", "Slow push-in over the whole clip (fast start/end, linear middle).", function (ctx) {
            var s = C.span(ctx, 45), Ls = C.carriers(ctx, "Zoom In", "rdylt09", s.t0, s.d);
            for (var i = 0; i < Ls.length; i++) {
                if (C.pro("S_BlurMoCurves")) EF.fx(Ls[i], "S_BlurMoCurves", { "Z Dist": { k: [[s.t0, 1, [10, 33]], [s.t1, 1 - 0.2 * ctx.I, [33, 10]]] }, "Wrap X": 3, "Wrap Y": 3 }, "EF Zoom");
                else { C.tile(Ls[i], 200); EF.fx(Ls[i], "ADBE Geometry2", { "Scale Height": { k: [[s.t0, 100, [10, 33]], [s.t1, 100 + 25 * ctx.I, [33, 10]]] }, "Uniform Scale": 1 }, "EF Zoom"); }
            }
        }, "S_BlurMoCurves"],
        ["cr_rd_pan", "Panning", "Constant smooth panning over the whole edit (S_Shake amp 0.2, freq 2.5).", function (ctx) {
            var L = EF.adj(ctx, "EF Panning (rdylt09)", 0, ctx.comp.duration); C.tag(L, "rdylt09");
            if (C.pro("S_Shake")) EF.fx(L, "S_Shake", { "Amplitude": 0.2 * ctx.I, "Frequency": 2.5, "Motion Blur": 1 }, "EF S_Shake");
            else EF.shake.rig(L, { amp: 25, freq: 1.2, rot: 0.5, blur: 120, base: 4 }, ctx);
        }, "S_Shake"],
        ["cr_rd_flicker", "Flicker", "Low-key flicker over the whole edit (amp 0.12, freq 15).", function (ctx) {
            var L = EF.adj(ctx, "EF Flicker (rdylt09)", 0, ctx.comp.duration); C.tag(L, "rdylt09");
            C.flicker(L, 0.12 * ctx.I, 15, 0);
        }, "S_Flicker"],
        ["cr_rd_fade", "Fade Flow", "Clip fades 50% → 100% → 30% so cuts feel less sudden. Select clips.", function (ctx) {
            var Ls = EF.selFootage(ctx, "Fade Flow");
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i], a = L.inPoint, b = L.outPoint;
                EF.keys(EF.tr(L, "ADBE Opacity"), [[a, 50, [80, 33]], [(a + b) / 2, 100, [80, 80]], [b - ctx.fd, 30, [33, 80]]]);
                C.tag(L, "rdylt09");
            }
        }],
        ["cr_rd_ghost", "Ghost Zoom", "Duplicates the clip and zooms the copy 101% → 180% while fading 70% → 0. Select clips.", function (ctx) {
            var Ls = EF.selFootage(ctx, "Ghost Zoom");
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i], G = L.duplicate(); G.name = L.name + " ghost"; C.tag(G, "rdylt09");
                var sc = EF.tr(G, "ADBE Scale"), v = sc.value, a = G.inPoint, b = G.outPoint;
                while (sc.numKeys) sc.removeKey(1);
                EF.keys(sc, [[a, [v[0] * 1.01, v[1] * 1.01], [6, 33]], [b, [v[0] * (1 + 0.8 * ctx.I), v[1] * (1 + 0.8 * ctx.I)], [33, 90]]]);
                EF.keys(EF.tr(G, "ADBE Opacity"), [[a, 70, [6, 33]], [b, 0, [33, 90]]]);
            }
        }],
        ["cr_rd_dirblur", "Blur Shake", "Directional blur 100 → 0 with mirrored edges (stock AE only).", function (ctx) {
            var s = C.span(ctx, 20), Ls = C.carriers(ctx, "Blur Shake", "rdylt09", s.t0, s.d);
            for (var i = 0; i < Ls.length; i++) {
                EF.fx(Ls[i], "ADBE Tile", { "Output Width": 100, "Output Height": 250, "Mirror Edges": 1 }, "EF Tile");
                EF.fx(Ls[i], "ADBE Motion Blur", { "Direction": 0, "Blur Length": { k: [[s.t0, 100 * ctx.I, [6, 33]], [s.t1, 0, [33, 85]]] } }, "EF Dir Blur");
            }
        }]
    ]);

    // ------------------------------------------------------------------ AfridiAE
    group("AfridiAE", "Smooth Shake Effect Tutorial", [
        ["cr_af_smooth", "Smooth Shake", "Springy vertical drop (-300 → 50 → -30 → 5 → 0) + blur 100→0 + brightness flash 100→0.", function (ctx) {
            var s = C.span(ctx, 33), t0 = s.t0, f = function (n) { return t0 + C.F(ctx, n); }, I = ctx.I;
            var end = Math.max(f(32), s.t1);
            var Ls = C.carriers(ctx, "Smooth Shake", "AfridiAE", t0, end - t0);
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i];
                C.dirBlur(L, [[t0, 100 * I, EASY], [t0 + (end - t0) / 2, 0, EASY]], 0);
                C.shift(L, ctx, "y", [[t0, -300 * I, [33, 33]], [f(5), 50 * I, [33, 20]], [f(12), -30 * I, EASY], [f(23), 5 * I, EASY], [f(32), 0, EASY]]);
                EF.fx(L, "ADBE Brightness & Contrast 2", { "Brightness": { k: [[t0, 100 * Math.min(I, 1.5), [70, 33]], [end, 0, [33, 50]]] } }, "EF Brightness");
            }
        }, "BCC Directional Blur, S_BlurMoCurves"]
    ]);

    // ------------------------------------------------------------------ theRichy
    function richyBase(ctx, label) {
        var tot = Math.max(20, Math.round(ctx.n * 2.5)) * ctx.fd, t0 = ctx.t - tot / 2, tc = ctx.t, t1 = ctx.t + tot / 2;
        var Ls = C.carriers(ctx, label, "theRichy", t0, tot + (label === "Skew Shake" ? 10 * ctx.fd : 0));
        for (var i = 0; i < Ls.length; i++) {
            C.tile(Ls[i], 200);
            C.sShake(Ls[i], ctx, [[t0, 0, [75, 33]], [tc, 1 * ctx.I, [5, 5]], [t1, 0, [33, 75]]], 30, true);
        }
        return { Ls: Ls, t0: t0, tc: tc, t1: t1 };
    }
    group("theRichy", "3 Easy Shake Effects in After Effects", [
        ["cr_ri_spike", "Spike Shake", "S_Shake (freq 30) that spikes to full on the playhead and back to 0. Put the playhead on the cut/beat.", function (ctx) { richyBase(ctx, "Spike Shake"); }, "S_Shake"],
        ["cr_ri_skew", "Skew Shake", "Spike shake + skew 0 → 26 → 0 with a spinning skew axis (time*370).", function (ctx) {
            var b = richyBase(ctx, "Skew Shake"), end = b.t1 + 10 * ctx.fd;
            for (var i = 0; i < b.Ls.length; i++) {
                EF.fx(b.Ls[i], "ADBE Geometry2", { "Skew": { k: [[b.t0, 0, [50, 33]], [b.tc, 26 * ctx.I, [3, 60]], [end, 0, [33, 80]]] }, "Skew Axis": { x: "time*370" } }, "EF Skew");
            }
        }, "S_Shake"],
        ["cr_ri_turb", "Turbulent Shake", "Spike shake + turbulent displace (amount 0→53→0, size 0→24→120).", function (ctx) {
            var b = richyBase(ctx, "Turbulent Shake");
            for (var i = 0; i < b.Ls.length; i++) {
                EF.fx(b.Ls[i], "ADBE Turbulent Displace", {
                    "Amount": { k: [[b.t0, 0, EASY], [b.tc, 53 * ctx.I, EASY], [b.t1, 0, EASY]] },
                    "Size": { k: [[b.t0, 2, EASY], [b.tc, 24, EASY], [b.t1, 120, EASY]] }
                }, "EF Turbulence");
            }
        }, "S_Shake"]
    ]);

    // ------------------------------------------------------------------ Ron_4K
    function ron(slide) {
        return function (ctx) {
            var pre = 10 * ctx.fd, d = Math.max(ctx.dur, 14 * ctx.fd), t0 = ctx.t - pre, t1 = ctx.t + d;
            var Ls = C.carriers(ctx, (slide > 20 ? "Hard" : "Soft") + " Twitch", "Ron_4K", t0, t1 - t0);
            for (var i = 0; i < Ls.length; i++) {
                C.tile(Ls[i], 200);
                C.twitch(Ls[i], ctx, [[t0, 0, [75, 33]], [ctx.t, 150 * ctx.I, [6, 6]], [t1, 0, [33, 80]]], { speed: 40, blur: 1, light: 1, slide: 1, blurAmount: 150, lightAmount: 30, slideAmount: slide });
            }
            return "builds 10f before the playhead";
        };
    }
    group("Ron_4K", "3 Viral Shake Effects In After Effects", [
        ["cr_ron_soft", "Soft Twitch", "Twitch 0 → 150 → 0 around the cut (slide 10). Playhead on the cut.", ron(10), "VC Twitch"],
        ["cr_ron_hard", "Hard Twitch", "Twitch 0 → 150 → 0 around the cut (slide 50). Playhead on the cut.", ron(50), "VC Twitch"]
    ]);

    // ------------------------------------------------------------------ Bart_VFX
    group("Bart_VFX", "Master smooth movement in After Effects", [
        ["cr_bart_snap", "Snappy Zoom", "Rapid scale hit with a long linear-ish tail, plus an overlapping slow zoom so motion never hard-stops.", function (ctx) {
            var t0 = ctx.t, f = function (n) { return t0 + n * ctx.fd; }, I = ctx.I;
            var Ls = C.carriers(ctx, "Snappy Zoom", "Bart_VFX", t0, Math.max(ctx.dur, 40 * ctx.fd));
            for (var i = 0; i < Ls.length; i++) {
                C.tile(Ls[i], 200);
                EF.fx(Ls[i], "ADBE Geometry2", { "Uniform Scale": 1, "Scale Height": { k: [[t0, 100, [0.1, 33]], [f(6), 100 + 14 * I, [33, 96]]] }, "#10": 0, "Shutter Angle": 270 }, "EF Snap");
                EF.fx(Ls[i], "ADBE Geometry2", { "Uniform Scale": 1, "Scale Height": { k: [[f(3), 100, [40, 33]], [f(40), 100 + 6 * I, [33, 90]]] } }, "EF Overlap");
            }
        }],
        ["cr_bart_float", "Camera Float", "Bart's camera expression: wiggle(1,8) on position + wiggle(1,0.3) on rotation, over the whole edit.", function (ctx) {
            var L = EF.adj(ctx, "EF Camera Float (Bart_VFX)", 0, ctx.comp.duration); C.tag(L, "Bart_VFX");
            C.tile(L, 200);
            EF.fx(L, "ADBE Geometry2", { "Position": { x: "wiggle(1," + EF.round(8 * ctx.I, 2) + ")" }, "Rotation": { x: "wiggle(1," + EF.round(0.3 * ctx.I, 2) + ")" }, "Uniform Scale": 1, "Scale Height": 102, "#10": 0, "Shutter Angle": 180 }, "EF Float");
        }],
        ["cr_bart_slide", "Speed-Matched Slide", "Transition: outgoing slope-up into a hard stop at the cut, incoming slope-down from the same speed. Playhead on the cut.", function (ctx) {
            var h = Math.max(4, Math.round(ctx.n / 2)) * ctx.fd, t0 = ctx.t - h, t1 = ctx.t + h;
            var L = EF.adj(ctx, "EF Speed-Matched Slide (Bart_VFX)", t0, t1 - t0); C.tag(L, "Bart_VFX");
            EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 0 }, "EF Tile");
            EF.fx(L, "ADBE Geometry2", { "Position": { k: [[t0, [ctx.cx, ctx.cy], [90, 33]], [ctx.t - ctx.fd, [ctx.cx - ctx.W * 0.5, ctx.cy], [0.1, 0.1, "hold"]], [ctx.t, [ctx.cx + ctx.W * 0.5, ctx.cy], [0.1, 0.1]], [t1, [ctx.cx, ctx.cy], [33, 90]]] }, "#10": 0, "Shutter Angle": 360 }, "EF Slide");
        }]
    ]);

    // ------------------------------------------------------------------ jayd3nfx
    group("jayd3nfx", "Mastering The Mograph Edit Style", [
        ["cr_jay_depth", "Mograph Depth Rig", "Select PNG/text layers: makes them 3D at staggered depths with soft drop shadows, parents them to a null and drifts it for parallax.", function (ctx) {
            if (!ctx.sel.length) throw new Error("Select the layers (PNGs, text, shapes) to stack in depth.");
            var c = ctx.comp, N = c.layers.addNull(); N.name = "Mograph Rig (jayd3nfx)"; N.threeDLayer = true; C.tag(N, "jayd3nfx");
            EF.tr(N, "ADBE Position").setValue([ctx.cx, ctx.cy, 0]);
            for (var i = 0; i < ctx.sel.length; i++) {
                var L = ctx.sel[i]; if (!(L instanceof AVLayer)) continue;
                L.threeDLayer = true; L.motionBlur = true;
                var p = EF.tr(L, "ADBE Position").value;
                EF.tr(L, "ADBE Position").setValue([p[0], p[1], -180 * i]);
                if (!EF.getFx(L, "EF Shadow")) EF.fx(L, "ADBE Drop Shadow", { "Opacity": 110, "Distance": 18, "Softness": 45, "Direction": 150 }, "EF Shadow");
                L.parent = N;
            }
            var d = Math.max(ctx.dur * 3, 1.5);
            EF.keys(EF.tr(N, "ADBE Position"), [[ctx.t, [ctx.cx + 120 * ctx.I, ctx.cy, 0], [85, 33]], [ctx.t + d, [ctx.cx - 120 * ctx.I, ctx.cy, 0], [33, 85]]]);
            c.motionBlur = true;
            return "drift the null to taste";
        }]
    ]);

    // ------------------------------------------------------------------ Marketing Demons (text)
    group("Marketing Demons", "the no-plugin word animation", [
        ["cr_md_words", "Word Rise", "Words rise 100px and fade in one by one: Based On Words, Ramp Up, Ease High -50 / Ease Low 100, Offset -100% → 100%. Uses the Text tab's text & style.", function (ctx) {
            var Ls = EF.text.targets(ctx, "Word Rise"), d = Math.max(ctx.dur, 1);
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i], t = Math.max(ctx.t, L.inPoint);
                var a = EF.animator(L, "EF Word Rise", { "ADBE Text Opacity": 0, "ADBE Text Position 3D": [0, 100, 0] });
                EF.set(a.sel(), { "Based On": 3, "Shape": 2, "Ease High": -50, "Ease Low": 100 });
                EF.set(a.sel(), { "ADBE Text Percent Offset": { k: [[t, -100, [33, 33]], [t + d, 100, [33, 33]]] } });
                C.tag(L, "Marketing Demons");
            }
        }]
    ]);
    // also offer Word Rise in the Text tab (before Captions)
    for (var tt = 0; tt < EF.tabs.length; tt++) if (EF.tabs[tt].id === "text") { var its = EF.tabs[tt].items; its.splice(its.length - 1, 0, "cr_md_words"); }

    EF.tabs.push(tab);
})();
