// EditForge: text presets. Creates a styled text layer at the playhead (or animates selected text layers).
(function () {
    var X = EF.text = {};
    X.opts = { text: "EDITFORGE", font: "Anton", size: 140, color: [1, 1, 1, 1], stroke: false, glow: false, caps: true, shadow: true };
    X.COLORS = [["White", "#ffffff"], ["Black", "#000000"], ["Red", "#ff1e3c"], ["Gold", "#ffc83d"], ["Cyan", "#2ee6ff"], ["Electric Blue", "#3d6bff"], ["Purple", "#a35cff"], ["Pink", "#ff4fd8"], ["Lime", "#9dff3a"], ["Orange", "#ff7a1a"]];

    // returns text layers to animate: selected text layers, or one new layer
    X.targets = function (ctx, label) {
        var out = [];
        for (var i = 0; i < ctx.sel.length; i++) if (ctx.sel[i] instanceof TextLayer) out.push(ctx.sel[i]);
        if (out.length) return out;
        var o = X.opts;
        var L = EF.textLayer(ctx, o.text, { font: o.font, size: o.size, color: o.color, stroke: o.stroke, strokeWidth: Math.max(2, o.size / 30), caps: o.caps }, ctx.t, Math.max(ctx.dur, 2.5));
        L.name = EF.trim(o.text).substr(0, 24) + " (" + label + ")";
        X.style(L, ctx);
        return [L];
    };
    X.style = function (L, ctx) {
        var o = X.opts;
        if (o.shadow) EF.fx(L, "ADBE Drop Shadow", { "Opacity": 150, "Distance": Math.round(o.size / 22), "Softness": Math.round(o.size / 8), "Direction": 160 }, "EF Shadow");
        if (o.glow) {
            if (EF.usePro("PEDG2")) EF.fx(L, "PEDG2", { "Radius": 350, "Exposure": 0.7 }, "EF Deep Glow");
            else EF.fx(L, "ADBE Glo2", { "Glow Threshold": 40, "Glow Radius": 35, "Glow Intensity": 1.2 }, "EF Glow");
        }
    };
    // range-selector reveal: animator props go from 'from' (selected) to normal as Start goes 0->100
    X.reveal = function (L, t, dur, props, opt) {
        opt = opt || {};
        var a = EF.animator(L, opt.name || "EF Reveal", props);
        var s = a.sel();
        EF.set(s, { "ADBE Text Percent Start": { k: [[t, 0, opt.ease || [70, 33]], [t + dur, 100, [33, 70]]] } });
        s = a.sel();
        EF.set(s, { "Shape": opt.shape || 2, "Based On": opt.basedOn || 1, "Ease High": opt.easeHigh || 0, "Ease Low": opt.easeLow || 0, "Randomize Order": opt.random ? 1 : 0 });
        if (opt.smooth !== undefined) EF.set(a.sel(), { "Smoothness": opt.smooth });
        return a;
    };

    var tab = { id: "text", label: "Text", items: [], options: true };
    function anim(id, label, tip, fn) {
        tab.items.push(EF.reg(id, label, tip + " Creates a text layer from the box above, or animates selected text layers.", function (ctx) {
            var Ls = X.targets(ctx, label), t0;
            for (var i = 0; i < Ls.length; i++) { t0 = Math.max(ctx.t, Ls[i].inPoint); fn(Ls[i], ctx, t0, Math.max(ctx.dur, 0.35)); }
        }));
    }
    anim("tx_pop", "Pop In", "Letters scale up one by one.", function (L, c, t, d) {
        X.reveal(L, t, d, { "ADBE Text Scale 3D": [0, 0, 100], "ADBE Text Opacity": 0 }, { shape: 6, easeHigh: 50 });
    });
    anim("tx_type", "Typewriter", "Characters appear one at a time.", function (L, c, t, d) {
        X.reveal(L, t, Math.max(d, 0.04 * L.property("ADBE Text Properties").property("ADBE Text Document").value.text.length), { "ADBE Text Opacity": 0 }, { shape: 1, ease: "linear", smooth: 0 });
    });
    anim("tx_slideup", "Slide Up Words", "Words rise up and fade in.", function (L, c, t, d) {
        X.reveal(L, t, d, { "ADBE Text Position 3D": [0, 120, 0], "ADBE Text Opacity": 0 }, { shape: 6, basedOn: 3, easeHigh: 70 });
    });
    anim("tx_blur", "Blur Reveal", "Random letters sharpen out of a blur.", function (L, c, t, d) {
        X.reveal(L, t, d * 1.3, { "ADBE Text Blur": [40, 40], "ADBE Text Opacity": 0, "ADBE Text Scale 3D": [160, 160, 100] }, { shape: 6, random: true });
    });
    anim("tx_tracking", "Tracking Glow", "Wide tracking that tightens in, with glow.", function (L, c, t, d) {
        var a = EF.animator(L, "EF Tracking", { "ADBE Text Tracking Amount": { k: [[t, 90 * c.I, [5, 33]], [t + d * 2, 0, [33, 90]]] }, "ADBE Text Opacity": { k: [[t, 0, "linear"], [t + d * 0.6, 100, "linear"]] } });
        EF.set(a.sel(), { "ADBE Text Percent End": 100 });
        if (!X.opts.glow) { if (EF.usePro("PEDG2")) EF.fx(L, "PEDG2", { "Radius": 300, "Exposure": 0.6 }, "EF Deep Glow"); else EF.fx(L, "ADBE Glo2", { "Glow Threshold": 40, "Glow Radius": 30, "Glow Intensity": 1 }, "EF Glow"); }
    });
    anim("tx_wave", "Wave", "Letters ride a continuous sine wave.", function (L, c) {
        var a = EF.animator(L, "EF Wave", { "ADBE Text Position 3D": [0, -Math.round(35 * c.I), 0] }, "ADBE Text Expressible Selector");
        EF.set(a.sel(), { "ADBE Text Expressible Amount": { x: "var s=Math.sin(time*6 - textIndex*0.55)*100; [s,s,s]" } });
    });
    anim("tx_wiggle", "Letter Wiggle", "Jittery letters (position + rotation).", function (L, c) {
        var a = EF.animator(L, "EF Wiggle", { "ADBE Text Position 3D": [Math.round(10 * c.I), Math.round(14 * c.I), 0], "ADBE Text Rotation": Math.round(10 * c.I) }, "ADBE Text Wiggly Selector");
        EF.set(a.sel(), { "Wiggles/Second": 4, "Correlation": 10 });
    });
    anim("tx_flicker", "Flicker In", "Random flicker before settling (exposure flicker).", function (L, c, t, d) {
        EF.tr(L, "ADBE Opacity").expression = "posterizeTime(18); var t=time-" + EF.round(t, 4) + "; t<0?0:(t<" + EF.round(d * 1.5, 3) + "?(random()>0.45?100:random(0,30)):100)";
        X.reveal(L, t, d, { "ADBE Text Opacity": 0 }, { shape: 1, random: true, ease: "linear" });
    });
    anim("tx_glitch", "Glitch Text", "Scrambled characters + jitter that resolve.", function (L, c, t, d) {
        var a = EF.animator(L, "EF Glitch", { "ADBE Text Character Offset": 12, "ADBE Text Position 3D": [Math.round(30 * c.I), 0, 0] }, "ADBE Text Wiggly Selector");
        EF.set(a.sel(), { "Wiggles/Second": 14, "Correlation": 0, "Max Amount": { k: [[t, 100, "hold"], [t + d * 2, 0, "hold"]] }, "Min Amount": { k: [[t, -100, "hold"], [t + d * 2, 0, "hold"]] } });
        EF.shake.rgb(L, 18 * c.I, "var t=time-" + EF.round(t, 4) + "; posterizeTime(15); t<" + EF.round(d * 2, 3) + "?$V*random(0.3,1.4):0");
    });
    anim("tx_turb", "Turbulence", "Warping, boiling edges.", function (L, c) {
        EF.fx(L, "ADBE Turbulent Displace", { "Amount": 35 * c.I, "Size": 25, "Complexity": 2, "Evolution": { x: "posterizeTime(12); time*360" } }, "EF Turbulence");
    });
    anim("tx_rotate", "Rotate In", "Letters spin into place.", function (L, c, t, d) {
        X.reveal(L, t, d, { "ADBE Text Rotation": -90, "ADBE Text Opacity": 0, "ADBE Text Position 3D": [0, -40, 0] }, { shape: 6 });
    });
    anim("tx_punch", "Scale Punch", "Whole word slams in from big + blurred.", function (L, c, t) {
        var sc = EF.tr(L, "ADBE Scale");
        EF.keys(sc, [[t, [250, 250, 100], [10, 10]], [t + 4 * c.fd, [92, 92, 100], [40, 40]], [t + 8 * c.fd, [100, 100, 100], [40, 80]]]);
        EF.fx(L, "ADBE Gaussian Blur 2", { "Blurriness": { k: [[t, 40, [10, 10]], [t + 4 * c.fd, 0, [10, 60]]] } }, "EF Punch Blur");
        EF.keys(EF.tr(L, "ADBE Opacity"), [[t, 0, "linear"], [t + 2 * c.fd, 100, "linear"]]);
    });
    anim("tx_bounce", "Bounce Drop", "Letters drop in with a bounce.", function (L, c, t, d) {
        var a = X.reveal(L, t, d * 1.4, { "ADBE Text Position 3D": [0, -260, 0], "ADBE Text Opacity": 0 }, { shape: 6, easeHigh: 100 });
        EF.tr(L, "ADBE Position").expression = "// overshoot\nvar t=time-" + EF.round(t, 4) + ", amp=" + Math.round(25 * c.I) + ";\nt>0? value+[0, amp*Math.sin(t*18)*Math.exp(-t*5)] : value";
    });

    // Captions / lyrics: one layer per line (| or new line), timed to markers or every 'Length' frames.
    tab.items.push(EF.reg("tx_captions", "Captions From Text", "Splits the text box by lines or '|' into timed layers. Uses markers on the selected layer (or comp markers) if present, else one every 'Length' frames.", function (ctx) {
        var parts = String(X.opts.text).split(/\r\n|\r|\n|\|/), lines = [];
        for (var i = 0; i < parts.length; i++) if (EF.trim(parts[i])) lines.push(EF.trim(parts[i]));
        if (!lines.length) throw new Error("Type some lines in the text box first.");
        var times = EF.markerTimes(ctx), starts = [];
        for (var j = 0; j < times.length; j++) if (times[j] >= ctx.t - 0.001) starts.push(times[j]);
        if (starts.length < lines.length) { var last = starts.length ? starts[starts.length - 1] : ctx.t - ctx.dur; while (starts.length < lines.length + 1) { last += ctx.dur; starts.push(last); } }
        if (starts.length === lines.length) starts.push(starts[starts.length - 1] + ctx.dur);
        var animId = X.captionAnim || "tx_pop", o = X.opts, made = [];
        for (var k = 0; k < lines.length; k++) {
            var L = EF.textLayer(ctx, lines[k], { font: o.font, size: o.size, color: o.color, stroke: o.stroke, caps: o.caps }, starts[k], starts[k + 1] - starts[k]);
            L.name = "Caption " + (k + 1);
            X.style(L, ctx);
            made.push(L);
        }
        // animate each with the chosen preset (applied to that layer only)
        for (var m = 0; m < made.length; m++) {
            for (var s = 1; s <= ctx.comp.numLayers; s++) ctx.comp.layer(s).selected = false;
            made[m].selected = true;
            EF.actions[animId].fn(EF.ctx({ t: made[m].inPoint, sel: [made[m]], dur: Math.min(ctx.dur, (made[m].outPoint - made[m].inPoint) * 0.5) }));
        }
        return lines.length + " captions";
    }));
    EF.tabs.push(tab);
})();
