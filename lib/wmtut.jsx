// EditForge: watermark/logo reveals rebuilt from YouTube tutorials (credited). No plugins needed.
// Uses the selected logo layer (image / shape / text) if one is selected, otherwise your Watermark "User @" text.
(function () {
    var W = EF.wmtut = {};
    var M = function () { return EF.mark.opts; };

    // build the "logo": selected layer, or a centred text of your name; precompose it so effects see the whole logo
    W.logo = function (ctx, name, dur, opts) {
        opts = opts || {};
        var L = null;
        for (var i = 0; i < ctx.sel.length; i++) { var s = ctx.sel[i]; if (s instanceof AVLayer && !s.adjustmentLayer) { L = s; break; } }
        if (!L) {
            var o = M(), txt = EF.trim(String(o.user || "username")).replace(/^@/, "");
            if (opts.caps) txt = txt.toUpperCase();
            L = EF.textLayer(ctx, txt, { font: opts.font || o.font, size: Math.round(ctx.W * (opts.size || 0.13)), color: [1, 1, 1], tracking: opts.tracking || 0 }, ctx.t, dur);
        }
        if (opts.noPrecomp) return L;
        var idx = L.index, inP = L.inPoint, outP = L.outPoint;
        ctx.comp.layers.precompose([idx], name, true);
        var P = ctx.comp.layer(idx);
        try { P.inPoint = inP; P.outPoint = outP; } catch (e) { }
        return P;
    };
    W.t0 = function (L, ctx) { return Math.max(ctx.t, L.inPoint); };
    W.tag = function (L, who) { try { L.comment = EF.TAG + ":Watermark:" + who; } catch (e) { } return L; };
    W.circle = function (L, ctx, a, b, feather, name) {
        var cx = L.width / 2, cy = L.height / 2, R = Math.sqrt(L.width * L.width + L.height * L.height) * 0.6;
        EF.addMask(L, { k: [[a, EF.ellipse(cx, cy, 2, 2), [50, 33]], [b, EF.ellipse(cx, cy, R, R), [33, 70]]] }, feather, MaskMode.ADD, name);
    };

    var tab = null; for (var t = 0; t < EF.tabs.length; t++) if (EF.tabs[t].id === "mark") tab = EF.tabs[t];
    var ids = [];
    var reg = function (id, label, who, src, tip, fn) {
        EF.reg(id, label + " · " + who, tip + "\nRecipe from " + who + "'s tutorial “" + src + "”. No plugins needed.\nUses the selected logo layer, or your User @ name.", function (ctx) {
            var r = fn(ctx); return (typeof r === "string" ? r + " – " : "") + "by " + who;
        }, { creator: who });
        ids.push(id);
    };

    // ---------------------------------------------------------------- sheikh sohel
    reg("wmt_sohel", "Glowing Lines Reveal", "sheikh sohel", "How to Create a Logo Reveal Animation with Glowing Lines",
        "A glowing white line races around the letters while the logo shrinks 200% → 100%, then a warm gradient copy and the clean logo reveal through soft circles (5 s).",
        function (ctx) {
            var P = W.logo(ctx, "Logo Holder (sheikh sohel)", 5, {}), t0 = W.t0(P, ctx);
            EF.keys(EF.tr(P, "ADBE Scale"), [[t0, [200, 200, 100], [55, 33]], [t0 + 3, [100, 100, 100], [33, 88]]]);
            var O = P.duplicate(), C = P.duplicate();   // order now: O, C, P
            P.moveBefore(O);                             // P (lines), O (original), C (colour)
            P.name = "Logo Lines (sheikh sohel)"; O.name = "Logo Original (sheikh sohel)"; C.name = "Logo Colour (sheikh sohel)";
            // glowing outline lines (Vegas on the logo's contours)
            EF.fx(P, "APC Vegas", {
                "Stroke": 1, "Render": 1,
                "#18": 1, "#19": 1,                                   // Segments 1, Length 1
                "#21": { k: [[t0, -270, [55, 33]], [t0 + 3, 0, [33, 88]]] },   // Rotation (animates the line around the logo)
                "#26": 1, "#27": [1, 1, 1, 1], "#28": Math.max(3, Math.round(ctx.W / 160)), "#29": 0.6,   // Transparent, white, width, hardness
                "#30": { k: [[t0 + 2, 1, "easy"], [t0 + 3, 0, "easy"]] }, "#31": 0.35, "#33": 0      // start / mid / end opacity
            }, "EF Glowing Lines");
            EF.fx(P, "ADBE Glo2", { "Glow Threshold": 30, "Glow Radius": 22, "Glow Intensity": 1.6 }, "EF Line Glow");
            // warm gradient copy (keeps the logo's alpha via Set Matte), revealed by a soft growing circle
            EF.fx(C, "ADBE Ramp", { "Start of Ramp": [C.width / 2, C.height * 0.42], "Start Color": EF.hex("#ffb01f"), "End of Ramp": [C.width / 2, C.height * 0.58], "End Color": EF.hex("#e0201b") }, "EF Gradient");
            EF.fx(C, "ADBE Set Matte3", { "Take Matte From Layer": C.index, "Use For Matte": 4 }, "EF Keep Logo Shape");
            W.circle(C, ctx, t0 + 0.8, t0 + 3, Math.round(ctx.W * 0.12), "EF Colour Reveal");
            // the clean logo, revealed a bit later
            W.circle(O, ctx, t0 + 3, t0 + 4.9, Math.round(ctx.W * 0.12), "EF Logo Reveal");
            var Ls = [P, O, C]; for (var i = 0; i < Ls.length; i++) { W.tag(Ls[i], "sheikh sohel"); Ls[i].label = 11; }
        });

    // ---------------------------------------------------------------- Motion Nations
    reg("wmt_nations", "Glow Outline Reveal", "Motion Nations", "This LOGO Animation Method is so POWERFUL (No Plugins)",
        "White, pink and orange edge-lights orbit the logo and converge, stacked glows bloom, then the logo itself fades in and settles (5 s).",
        function (ctx) {
            var P = W.logo(ctx, "Glow Logo (Motion Nations)", 5, {}), t0 = W.t0(P, ctx), cx = P.width / 2, cy = P.height / 2;
            // size factor: the tutorial's values suit a ~500px logo; scale down for a name-sized one
            var inner = P.source instanceof CompItem && P.source.numLayers ? P.source.layer(1).sourceRectAtTime(t0 - P.startTime, false) : { height: 500 };
            var k = EF.clamp(inner.height / 500, 0.2, 1.5);
            P.name = "Glow Outline Logo (Motion Nations)";
            P.blendingMode = BlendingMode.ADD;           // black inside disappears over footage
            EF.fx(P, "ADBE Fill", { "Color": [0, 0, 0, 1] }, "EF Black Inside");
            var cols = [[1, 1, 1, 1], EF.hex("#ff5fd2"), EF.hex("#ff9a2e")], off = [0, 130, 250];
            for (var s = 0; s < 3; s++) {
                EF.fx(P, "CC Light Sweep", {
                    "Center": [cx, cy], "Shape": 1, "Light Color": cols[s],
                    "Direction": { k: [[t0, off[s], [70, 33]], [t0 + 3, 720, [33, 85]]] },
                    "Width": { k: [[t0, 0, "easy"], [t0 + 0.8, Math.round(55 * k), "easy"], [t0 + 2.2, Math.round(90 * k), "easy"], [t0 + 3.3, 0, "easy"]] },
                    "Sweep Intensity": s === 0 ? { k: [[t0 + 2.4, 0, "easy"], [t0 + 2.9, 45, "easy"], [t0 + 3.4, 0, "easy"]] } : 0,
                    "Edge Intensity": s === 0 ? { k: [[t0, 150, "easy"], [t0 + 2.9, 420, "easy"], [t0 + 3.5, 150, "easy"]] } : 150,
                    "Edge Thickness": Math.max(1, Math.round(3 * k))
                }, "EF Edge Light " + (s + 1));
            }
            var radii = [50, 165, 500, 1000], gi = [1.3, 0.9, 0.6, 0.4];
            for (var g = 0; g < radii.length; g++) EF.fx(P, "ADBE Glo2", { "Glow Threshold": 24, "Glow Radius": Math.round(radii[g] * k), "Glow Intensity": gi[g] }, "EF Glow " + (g + 1));
            EF.fx(P, "CS Composite", { "Opacity": { k: [[t0 + 2.7, 0, "easy"], [t0 + 3.4, 100, "easy"]] } }, "EF Logo In");
            EF.keys(EF.tr(P, "ADBE Scale"), [[t0, [100, 100, 100], "easy"], [t0 + 5, [92, 92, 100], "easy"]]);
            W.tag(P, "Motion Nations"); P.label = 11;
        });

    // ---------------------------------------------------------------- FURREAL PRODUCTIONS
    reg("wmt_furreal", "3D Letters Assemble", "FURREAL PRODUCTIONS", "3D Watermark Tutorial",
        "Your name in 3D: letters fly in from scattered positions and spin into place, a glow blooms and the frame hits on landing (4.5 s). Pro adds Deep Glow + RSMB.",
        function (ctx) {
            var T = W.logo(ctx, "", 4.5, { caps: true, tracking: 180, size: 0.1, noPrecomp: true }), t0 = W.t0(T, ctx), land = t0 + 1.6;
            if (!(T instanceof TextLayer)) throw new Error("3D Letters works on text – deselect layers to use your User @ name.");
            T.name = "3D Letters (FURREAL PRODUCTIONS)";
            T.threeDLayer = true; T.threeDPerChar = true; T.motionBlur = true; ctx.comp.motionBlur = true;
            var a = EF.animator(T, "EF Fly In", { "ADBE Text Position 3D": [0, 0, -1200], "ADBE Text Rotation X": 160, "ADBE Text Rotation Y": -120, "ADBE Text Opacity": 0 });
            EF.set(a.sel(), { "ADBE Text Percent Start": { k: [[t0, 0, [60, 33]], [land, 100, [33, 80]]] } });
            EF.set(a.sel(), { "Shape": 6, "Randomize Order": 1 });
            var w = EF.animator(T, "EF Scatter", { "ADBE Text Position 3D": [Math.round(ctx.W * 0.45), Math.round(ctx.H * 0.35), 900] }, "ADBE Text Wiggly Selector");
            EF.set(w.sel(), { "Wiggles/Second": 0.6, "Correlation": 0, "Max Amount": { k: [[t0, 100, [50, 33]], [land, 0, [33, 85]]] }, "Min Amount": { k: [[t0, -100, [50, 33]], [land, 0, [33, 85]]] } });
            if (EF.usePro("PEDG2")) EF.fx(T, "PEDG2", { "Radius": 250, "Exposure": 0.45, "Threshold": 0.3 }, "EF Deep Glow");
            else EF.fx(T, "ADBE Glo2", { "Glow Threshold": 35, "Glow Radius": 30, "Glow Intensity": 1.1 }, "EF Glow");
            if (EF.usePro("Smart Motion Blur 3.x")) EF.fx(T, "Smart Motion Blur 3.x", { "Blur Amount": 0.6 }, "EF RSMB");
            EF.keys(EF.tr(T, "ADBE Opacity"), [[t0 + 4.1, 100, "easy"], [t0 + 4.5, 0, "easy"]]);
            W.tag(T, "FURREAL PRODUCTIONS"); T.label = 11;
            // landing hit on an adjustment layer
            var A = EF.adj(EF.ctx({ t: land, sel: [] }), "EF Landing Hit (FURREAL PRODUCTIONS)", land, 12 * ctx.fd);
            EF.shake.impact(A, ctx, land, { amp: 28, rot: 1.5, punch: 6, steps: 4, spacing: 2 });
            W.tag(A, "FURREAL PRODUCTIONS");
            A.moveBefore(T);
        });

    if (tab) { tab.tutorials = ids; for (var k = 0; k < ids.length; k++) tab.items.push(ids[k]); }
})();
