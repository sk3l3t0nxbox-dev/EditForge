// EditForge: shakes (expression rigs you can tweak afterwards, keyframed hits, Sapphire S_Shake when Pro is on)
(function () {
    var S = EF.shake = {};

    // RGB split that works in stock AE (VR Chromatic Aberrations); expr scales the offset over time.
    S.rgb = function (L, px, expr) {
        if (EF.usePro("Universe_Distort_RGB_Separation") && EF.state.proRGB) {
            return EF.fx(L, "Universe_Distort_RGB_Separation", { "Radius": expr ? { v: px, x: expr } : px }, "EF RGB");
        }
        var e = expr || "";
        return EF.fx(L, "Mettle SkyBox Chromatic Aberrat", {
            "Falloff Distance": 0,
            "Aberration (Red)": { v: px, x: e ? e.replace(/\$V/g, String(px)) : "value" },
            "Aberration (Green)": 0,
            "Aberration (Blue)": { v: -px, x: e ? e.replace(/\$V/g, String(-px)) : "value" }
        }, "EF RGB");
    };

    // Wiggle rig: sliders + Motion Tile (mirrored edges) + Transform with its own motion blur.
    S.rig = function (L, o, ctx) {
        EF.slider(L, "EF Amp", EF.round((o.amp || 0) * ctx.I, 2));
        EF.slider(L, "EF Freq", o.freq || 8);
        EF.slider(L, "EF Rot", EF.round((o.rot || 0) * ctx.I, 2));
        EF.slider(L, "EF Zoom", EF.round((o.zoom || 0) * ctx.I, 2));
        EF.slider(L, "EF Decay", o.decay || 0);
        if (!EF.getFx(L, "EF Tile")) EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
        var pre = (o.twitch ? "posterizeTime(" + o.twitch + ");\n" : "") +
            "var a=effect('EF Amp')('Slider'), f=effect('EF Freq')('Slider'), d=effect('EF Decay')('Slider');\n" +
            "var e=Math.exp(-d*Math.max(0,time-inPoint));\n";
        var mx = o.mode === "y" ? 0 : 1, my = o.mode === "x" ? 0 : 1;
        EF.fx(L, "ADBE Geometry2", {
            "Uniform Scale": 0,
            "Position": { x: pre + "var w=wiggle(f,a)-value;\nvalue+[w[0]*e*" + mx + ", w[1]*e*" + my + "]" },
            "Rotation": { x: pre + "var r=effect('EF Rot')('Slider');\nvalue+(wiggle(f,r)-value)*e" },
            "Scale Height": { x: pre + "var z=effect('EF Zoom')('Slider');\n" + (100 + (o.base || 0)) + "+Math.abs(wiggle(f,z)-value)*e" },
            "Scale Width": { x: "effect('EF Shake')('Scale Height')" },
            "#10": 0, "Shutter Angle": o.blur === undefined ? 180 : o.blur
        }, "EF Shake");
        if (o.rgb) S.rgb(L, o.rgb * ctx.I, "posterizeTime(" + (o.twitch || 24) + "); var e=Math.exp(-" + (o.decay || 0) + "*Math.max(0,time-inPoint)); $V*e*random(0.3,1.2)");
    };

    // Sapphire S_Shake version (Pro).
    S.sapphire = function (L, o, ctx, t0, t1) {
        var amp = (o.amp || 30) / 40 * ctx.I;
        var keys = o.decay ? { k: [[t0, amp, "linear"], [t1, amp * 0.05, "linear"]] } : amp;
        EF.fx(L, "S_Shake", {
            "Amplitude": keys, "Frequency": (o.freq || 8) * 1.2,
            "X Rand Amp": o.mode === "y" ? 0 : 192, "Y Rand Amp": o.mode === "x" ? 0 : 96 * (o.mode === "y" ? 2 : 1),
            "Tilt Rand Amp": (o.rot || 0) * 2, "Z Rand Amp": (o.zoom || 0) / 40,
            "Motion Blur": o.blur === 0 ? 0 : 1, "Mo Blur Length": 1.5,
            "Red Amplitude": o.rgb ? 1.3 : 1, "Blue Amplitude": o.rgb ? 0.7 : 1
        }, "EF S_Shake");
    };

    // Keyframed decaying hit centred on t0 (works on any carrier). o: {amp, rot, punch, steps, spacing, mode, flash}
    S.impact = function (L, ctx, t0, o) {
        var fd = ctx.fd, A = (o.amp || 60) * ctx.I, R = (o.rot || 0) * ctx.I, sp = o.spacing || 2, steps = o.steps || 5;
        var mx = o.mode === "y" ? 0 : 1, my = o.mode === "x" ? 0 : 1;
        var seq = [[1, -0.65], [-0.8, 0.5], [0.55, -0.4], [-0.32, 0.22], [0.15, -0.1], [-0.06, 0.04]];
        var kp = [[t0, [ctx.cx, ctx.cy], [20, 20]]], kr = [[t0, 0, [20, 20]]];
        for (var i = 0; i < steps && i < seq.length; i++) {
            var tt = t0 + (i + 1) * sp * fd;
            kp.push([tt, [ctx.cx + seq[i][0] * A * mx, ctx.cy + seq[i][1] * A * my], [25, 25]]);
            kr.push([tt, (i % 2 ? -1 : 1) * R * Math.pow(0.65, i), [25, 25]]);
        }
        var tend = t0 + (steps + 1) * sp * fd;
        kp.push([tend, [ctx.cx, ctx.cy], [25, 60]]); kr.push([tend, 0, [25, 60]]);
        var props = { "Uniform Scale": 0, "Position": { k: kp }, "#10": 0, "Shutter Angle": o.blur === undefined ? 270 : o.blur };
        if (R) props["Rotation"] = { k: kr };
        if (o.punch) {
            props["Scale Height"] = { k: [[t0, 100 + o.punch * ctx.I, [10, 10]], [tend, 100, [10, 70]]] };
            props["Scale Width"] = { x: "effect('EF Hit')('Scale Height')" };
        }
        if (!EF.getFx(L, "EF Tile")) EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
        EF.fx(L, "ADBE Geometry2", props, "EF Hit");
        if (o.flash) EF.fx(L, "ADBE Exposure2", { "Exposure": { k: [[t0, o.flash * ctx.I, [5, 5]], [t0 + 4 * fd, 0, [10, 60]]] } }, "EF Flash");
        if (o.rgb) EF.shake.rgb(L, o.rgb * ctx.I, "var t=time-" + EF.round(t0, 4) + "; t<0?0:$V*Math.exp(-t*8)");
        return tend;
    };

    function wiggleShake(id, label, tip, o) {
        return EF.reg(id, label, tip, function (ctx) {
            var t0 = ctx.t, t1 = ctx.t + ctx.dur;
            var Ls = EF.carriers(ctx, "EF " + label, t0, ctx.dur);
            for (var i = 0; i < Ls.length; i++) {
                if (o.pro !== false && EF.usePro("S_Shake")) S.sapphire(Ls[i], o, ctx, t0, t1);
                else S.rig(Ls[i], o, ctx);
            }
            return EF.usePro("S_Shake") && o.pro !== false ? "Sapphire S_Shake" : "tweak EF Amp / Freq / Decay sliders";
        });
    }
    function hitShake(id, label, tip, o) {
        return EF.reg(id, label, tip, function (ctx) {
            var span = Math.max(ctx.dur, ((o.steps || 5) + 1) * (o.spacing || 2) * ctx.fd);
            var Ls = EF.carriers(ctx, "EF " + label, ctx.t, span);
            for (var i = 0; i < Ls.length; i++) S.impact(Ls[i], ctx, ctx.t, o);
        });
    }

    var tab = { id: "shake", label: "Shakes", items: [] };
    tab.items.push(
        wiggleShake("shake_smooth", "Smooth Handheld", "Gentle camera float. Good on slow clips and text.", { amp: 14, freq: 1.4, rot: 0.6, blur: 90, base: 4, pro: false }),
        wiggleShake("shake_hard", "Hard Shake", "Aggressive decaying shake with motion blur.", { amp: 70, freq: 12, rot: 3, zoom: 5, decay: 4, blur: 300, base: 3 }),
        wiggleShake("shake_twitch", "Twitch", "Choppy 12fps twitch with RGB split.", { amp: 45, freq: 10, rot: 2.5, zoom: 7, decay: 2.5, twitch: 12, blur: 0, rgb: 18, base: 4 }),
        wiggleShake("shake_x", "X Shake", "Horizontal-only shake.", { amp: 85, freq: 14, mode: "x", decay: 5, blur: 300 }),
        wiggleShake("shake_y", "Y Shake", "Vertical-only shake.", { amp: 85, freq: 14, mode: "y", decay: 5, blur: 300 }),
        wiggleShake("shake_rot", "Rotation Shake", "Twisting shake, no position move.", { amp: 0, freq: 10, rot: 7, zoom: 6, decay: 4, blur: 300, base: 8 }),
        wiggleShake("shake_quake", "Earthquake", "Constant heavy rumble (no decay).", { amp: 35, freq: 6, rot: 1.5, zoom: 3, blur: 200, base: 4 }),
        wiggleShake("shake_chroma", "Chroma Shake", "Hard shake plus strong RGB split.", { amp: 55, freq: 11, rot: 2, zoom: 4, decay: 3.5, blur: 250, rgb: 30, base: 3 }),
        hitShake("shake_impact", "Impact Hit", "Keyframed decaying hit with zoom punch. Put the playhead on the beat.", { amp: 70, rot: 3, punch: 12, steps: 5, spacing: 2 }),
        hitShake("shake_flash", "Flash Shake", "Impact hit + exposure flash.", { amp: 75, rot: 3, punch: 15, steps: 5, spacing: 2, flash: 2.5 }),
        hitShake("shake_microx", "Micro Hit X", "Small fast horizontal hit for subtle beats.", { amp: 30, steps: 4, spacing: 1, mode: "x", punch: 4 }),
        hitShake("shake_rgbhit", "RGB Hit", "Hit with an RGB split burst.", { amp: 60, rot: 2, punch: 10, steps: 5, spacing: 2, rgb: 35 })
    );

    EF.reg("shake_zoompulse", "Zoom Pulse", "Quick scale bump with radial blur, on the beat.", function (ctx) {
        var t0 = ctx.t, t1 = ctx.t + Math.max(ctx.dur, 6 * ctx.fd), Ls = EF.carriers(ctx, "EF Zoom Pulse", t0, t1 - t0);
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i];
            EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
            EF.fx(L, "ADBE Geometry2", { "Uniform Scale": 0, "Scale Height": { k: [[t0, 100 + 22 * ctx.I, [5, 5]], [t1, 100, [10, 80]]] }, "Scale Width": { x: "effect('EF Pulse')('Scale Height')" } }, "EF Pulse");
            EF.fx(L, "CC Radial Fast Blur", { "Amount": { k: [[t0, 45 * Math.min(ctx.I, 2), [5, 5]], [t1, 0, [10, 70]]] } }, "EF Zoom Blur");
        }
    });
    EF.reg("shake_spin", "Spin Punch", "Rotational jolt with spin blur.", function (ctx) {
        var fd = ctx.fd, t0 = ctx.t, Ls = EF.carriers(ctx, "EF Spin Punch", t0, Math.max(ctx.dur, 10 * fd));
        var R = 12 * ctx.I;
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i];
            EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
            EF.fx(L, "ADBE Geometry2", {
                "Rotation": { k: [[t0, -R, [10, 10]], [t0 + 3 * fd, R * 0.55, [30, 30]], [t0 + 6 * fd, -R * 0.2, [30, 30]], [t0 + 9 * fd, 0, [30, 70]]] },
                "Uniform Scale": 0, "Scale Height": { k: [[t0, 100 + 15 * ctx.I, [10, 10]], [t0 + 9 * fd, 100, [10, 70]]] },
                "Scale Width": { x: "effect('EF Spin')('Scale Height')" }, "#10": 0, "Shutter Angle": 360
            }, "EF Spin");
        }
    });
    EF.reg("shake_bounce", "Bounce Drop", "Springy vertical drop that settles.", function (ctx) {
        var fd = ctx.fd, t0 = ctx.t, Ls = EF.carriers(ctx, "EF Bounce", t0, Math.max(ctx.dur, 14 * fd)), A = 90 * ctx.I;
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i];
            EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
            EF.fx(L, "ADBE Geometry2", {
                "Position": { k: [[t0, [ctx.cx, ctx.cy - A], [10, 10]], [t0 + 3 * fd, [ctx.cx, ctx.cy + A * 0.45], [40, 20]], [t0 + 7 * fd, [ctx.cx, ctx.cy - A * 0.15], [40, 40]], [t0 + 11 * fd, [ctx.cx, ctx.cy + A * 0.05], [40, 40]], [t0 + 14 * fd, [ctx.cx, ctx.cy], [40, 80]]] },
                "#10": 0, "Shutter Angle": 270
            }, "EF Bounce");
        }
    });
    tab.items.push("shake_zoompulse", "shake_spin", "shake_bounce");
    EF.tabs.push(tab);
})();
