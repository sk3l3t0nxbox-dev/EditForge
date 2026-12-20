// EditForge: Twixtor tab - smooth slow-mo recipes from creators' tutorials, credited.
// Select clip(s) and click. Each recipe sets Twixtor exactly like the creator and keys its Speed % curve
// across the clip. No Twixtor installed? It falls back to AE's Timewarp (Pixel Motion) with the same curve.
(function () {
    var X = EF.twx = {};
    var PRO = "Twixtor 45", LITE = "Twixtor 45 Lite";
    // Twixtor 7/8 menu positions (read from the plugin): Image Prep 2 = Contrast/Edge Enhance,
    // Frame Interp 3 = Motion Weighted Blend, Warping 1 = Inverse, 2 = Inverse w/ Smart Blend, Time Remap Mode 1 = Speed.

    // motion blur + pixel-motion frame blending on the clip (and the comp switches), as most creators do first
    X.blend = function (L, ctx) {
        try { L.motionBlur = true; } catch (e) { }
        try { L.frameBlendingType = FrameBlendingType.PIXEL_MOTION; } catch (e2) { }
        ctx.comp.motionBlur = true; ctx.comp.frameBlending = true;
    };
    // precompose a clip (keeps its trim) so Twixtor reads clean frames
    X.precomp = function (L, ctx) {
        if (L.source instanceof CompItem) return L;
        var inP = L.inPoint, outP = L.outPoint, idx = L.index, nm = L.name;
        ctx.comp.layers.precompose([idx], nm + " (twixtor)", true);
        var P = ctx.comp.layer(idx);
        try { P.inPoint = inP; P.outPoint = outP; } catch (e) { }
        return P;
    };
    X.srcFps = function (L, ctx) {
        try {
            var s = L.source;
            while (s instanceof CompItem && s.numLayers === 1 && s.layer(1).source) s = s.layer(1).source; // look inside our precomp
            if (s && s.frameRate) return EF.round(s.frameRate, 3);
        } catch (e) { }
        return ctx.fps;
    };
    X.clear = function (L) {
        var fx = EF.fxParade(L);
        for (var k = fx.numProperties; k >= 1; k--) if (/^EF (Twixtor|Timewarp)/.test(fx.property(k).name)) fx.property(k).remove();
    };
    // apply a recipe to one clip. r = {pro, precomp, blend, props, keys(a, b, fd) -> [[t, speed, ease]...]}
    X.apply = function (L, ctx, r, who) {
        if (r.blend) X.blend(L, ctx);
        var fps = X.srcFps(L, ctx);
        if (r.precomp) L = X.precomp(L, ctx);
        X.clear(L);
        var a = L.inPoint, b = L.outPoint, keys = r.keys(a, b, ctx.fd, b - a);
        for (var i = 0; i < keys.length; i++) keys[i][0] = EF.clamp(keys[i][0], a, b - ctx.fd / 2);
        // Twixtor/Timewarp accumulate speed from the LAYER START: hold 100% over the trimmed head so the clip
        // still starts on the frame you trimmed to.
        // (two linear 100% keys: Twixtor ignores AE hold keyframes)
        if (L.startTime < a - ctx.fd * 1.5) keys.unshift([L.startTime, 100, "linear"], [a - ctx.fd, 100, "linear"]);
        var match = r.pro ? PRO : LITE;
        if (!EF.hasFx(match)) match = EF.hasFx(PRO) ? PRO : (EF.hasFx(LITE) ? LITE : null);
        if (match) {
            var props = { "In FPS is Out FPS": 0, "Input: Frame Rate": fps, "Time Remap Mode": 1, "Speed %": { k: keys } };
            for (var p in r.props) if (r.props.hasOwnProperty(p)) {
                if (match === LITE && p === "Warping") { props["Smart Blend"] = r.props[p] === 2 ? 1 : 0; continue; }
                if (match === LITE && p === "Main_BG Sensitivity") { props["Motion Sensitivity"] = r.props[p]; continue; }
                if (match === PRO && (p === "Motion Sensitivity" || p === "Smart Blend")) { if (p === "Motion Sensitivity") props["Main_BG Sensitivity"] = r.props[p]; continue; }
                props[p] = r.props[p];
            }
            EF.fx(L, match, props, "EF Twixtor (" + who + ")");
        } else {
            EF.fx(L, "ADBE Timewarp", { "Method": 3, "Adjust Time By": 1, "Speed": { k: keys } }, "EF Timewarp (" + who + ")");
        }
        try { L.comment = EF.TAG + ":Twixtor:" + who; } catch (e) { }
        return match ? (match === PRO ? "Twixtor Pro" : "Twixtor") + " @ " + fps + "fps input" : "Timewarp (no Twixtor installed)";
    };

    var tab = { id: "twixtor", label: "Twixtor", items: [], groups: [] };
    function group(who, src, list) {
        var g = { who: who, src: src, items: [] };
        for (var i = 0; i < list.length; i++) (function (it) {
            EF.reg(it[0], it[1] + " · " + who, it[2] + "\nRecipe from " + who + "'s tutorial “" + src + "”.\nSelect your clip(s) first.", function (ctx) {
                var Ls = EF.selFootage(ctx, "Twixtor"), msg = "";
                for (var j = 0; j < Ls.length; j++) msg = X.apply(Ls[j], ctx, it[3], who);
                return Ls.length + " clip" + (Ls.length > 1 ? "s" : "") + " – " + msg + " – by " + who;
            }, { creator: who });
            g.items.push(it[0]); tab.items.push(it[0]);
        })(list[i]);
        tab.groups.push(g);
    }
    var F = function (fd, n) { return n * fd; };

    group("rdylt09", "HOW TO: Make Smooth Twixtor / Smooth Twixtor Tutorial", [
        ["twx_rd_pro", "Fast-Slow-Fast", "Precompose + blend, then Speed 250% → 65% in 10f, hold, back to 250% over the last 10f. Fast at both ends.",
            { pro: true, precomp: true, blend: true, props: { "Image Prep": 2, "Frame Interp": 3, "Warping": 2 },
              keys: function (a, b, fd) { return [[a, 250, [5, 33]], [a + F(fd, 10), 65, [33, 75]], [b - F(fd, 10), 65, [75, 33]], [b, 250, [33, 5]]]; } }],
        ["twx_rd_lite", "Deep Slow", "Plain Twixtor, motion sensitivity 100: Speed 100 → 135 → 6% (near freeze), hold, 110% at the end.",
            { pro: false, precomp: true, blend: true, props: { "Motion Sensitivity": 100 },
              keys: function (a, b, fd) { return [[a, 100, "linear"], [a + F(fd, 1), 135, "linear"], [a + F(fd, 6), 6, "linear"], [b - F(fd, 6), 6, "linear"], [b, 110, "linear"]]; } }]
    ]);
    group("Oracle Edits", "Smooth twixtor tutorial in After Effects", [
        ["twx_oracle", "Velocity Slow", "Speed 200% eases down to 30% and lingers, then snaps back to 200%. Best in a 60fps comp.",
            { pro: true, precomp: false, blend: false, props: { "Image Prep": 2, "Frame Interp": 3, "Warping": 1 },
              keys: function (a, b, fd, d) { return [[a, 200, [50, 33]], [a + d * 0.45, 30, [85, 60]], [b, 200, [33, 5]]]; } }]
    ]);
    group("Tylix", "Smooth Twixtor settings for your edits", [
        ["twx_tylix", "Smooth U", "Speed 180% → 40% → 180% with a U-shaped ease, Inverse w/ Smart Blend, BG sensitivity 100.",
            { pro: true, precomp: false, blend: false, props: { "Image Prep": 2, "Frame Interp": 3, "Warping": 2, "Main_BG Sensitivity": 100 },
              keys: function (a, b, fd, d) { return [[a, 180, [8, 33]], [a + d / 2, 40, [80, 80]], [b, 180, [33, 8]]]; } }]
    ]);
    group("SpooFX", "How to Get SUPER SMOOTH Twixtor (Easy & Fast)", [
        ["twx_spoo", "Snap Slow", "Precompose, then Speed 200% → 40% in a few frames, hold 40%, 180% at the end. No graphs (linear), like SpooFX.",
            { pro: false, precomp: true, blend: false, props: { "Image Prep": 2, "Frame Interp": 3 },
              keys: function (a, b, fd) { return [[a, 200, "linear"], [a + F(fd, 6), 40, "linear"], [b - F(fd, 8), 40, "linear"], [b, 180, "linear"]]; } }]
    ]);
    group("Patrick AE", "Smooth Twixtor for your Edits!", [
        ["twx_patrick", "Silky 140-30", "Frame blending + motion blur, then Speed 140% → 30% → 140% eased. Best in a 60fps comp.",
            { pro: true, precomp: false, blend: true, props: {},
              keys: function (a, b, fd, d) { return [[a, 140, [8, 33]], [a + d / 2, 30, [70, 70]], [b, 140, [33, 8]]]; } }]
    ]);

    // utilities
    var util = { who: "Tools", src: "", items: [] };
    var U = function (id, label, tip, fn) { EF.reg(id, label, tip, fn); util.items.push(id); tab.items.push(id); };
    U("twx_prep", "Prep Clips", "Motion blur + pixel-motion frame blending on selected clips (step 1 in most tutorials).", function (ctx) {
        var Ls = EF.selFootage(ctx, "prep"); for (var i = 0; i < Ls.length; i++) X.blend(Ls[i], ctx); return Ls.length + " clips prepped";
    });
    U("twx_precomp", "Precompose Clips", "Precompose each selected clip on its own (keeps trims) before Twixtor.", function (ctx) {
        var Ls = EF.selFootage(ctx, "precompose"); for (var i = Ls.length - 1; i >= 0; i--) X.precomp(Ls[i], ctx); return Ls.length + " precomposed";
    });
    U("twx_60", "Comp → 60 fps", "Set this comp to 60 fps (Oracle Edits / Patrick AE recommend it for smooth Twixtor).", function (ctx) { ctx.comp.frameRate = 60; return "comp is 60 fps"; });
    U("twx_clear", "Remove Twixtor", "Removes EditForge Twixtor/Timewarp effects from selected clips.", function (ctx) {
        var Ls = EF.selFootage(ctx); for (var i = 0; i < Ls.length; i++) X.clear(Ls[i]); return "removed";
    });
    tab.groups.push(util);
    EF.tabs.push(tab);
})();
