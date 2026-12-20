// EditForge: overlays + looks layered on top (procedural, no footage needed) and your own overlay folder.
(function () {
    var O = EF.overlay = {};
    O.leak = function (L, ctx) {
        EF.fx(L, "ADBE Fractal Noise", { "Fractal Type": 1, "Noise Type": 3, "Contrast": 140, "Brightness": -20, "Scale": 900, "Complexity": 2, "Evolution": { x: "time*90" }, "Offset Turbulence": { x: "value+[time*" + Math.round(ctx.W * 0.25) + ",0]" } }, "EF Leak Noise");
        EF.fx(L, "ADBE Tritone", { "Highlights": [1, 0.85, 0.55, 1], "Midtones": [1, 0.35, 0.08, 1], "Shadows": [0, 0, 0, 1] }, "EF Leak Color");
        EF.fx(L, "ADBE Gaussian Blur 2", { "Blurriness": 120, "Repeat Edge Pixels": 1 }, "EF Leak Soft");
        L.blendingMode = BlendingMode.SCREEN;
    };
    var tab = { id: "fx", label: "Overlays", items: [] };
    var reg = function (id, label, tip, fn) { tab.items.push(EF.reg(id, label, tip, fn)); };
    // span: the whole comp by default; with "Selected layers" target the effect goes on the selected layers
    var whole = function (ctx) { return { t: 0, d: ctx.comp.duration }; };

    reg("ov_grain", "Film Grain", "Animated film grain (overlay blend).", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Film Grain", [0.5, 0.5, 0.5], s.t, s.d);
        EF.fx(L, "ADBE Fractal Noise", { "Noise Type": 1, "Contrast": 260, "Scale": 6, "Complexity": 1, "Evolution": { x: "posterizeTime(24); time*3000" } }, "EF Grain");
        L.blendingMode = BlendingMode.OVERLAY; EF.tr(L, "ADBE Opacity").setValue(Math.min(100, 22 * ctx.I));
    });
    reg("ov_leak", "Light Leak", "Drifting warm light leak (screen).", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Light Leak", [0, 0, 0], s.t, s.d);
        O.leak(L, ctx); EF.tr(L, "ADBE Opacity").setValue(Math.min(100, 55 * ctx.I));
    });
    reg("ov_vhs", "VHS", "Tape wobble, colour bleed, noise and scanlines.", function (ctx) {
        var s = whole(ctx), L = EF.adj(ctx, "EF VHS", s.t, s.d);
        EF.fx(L, "ADBE Wave Warp", { "Wave Type": 9, "Wave Height": 3 * ctx.I, "Wave Width": 400, "Direction": 0, "Wave Speed": 3, "Pinning": 1 }, "EF Tape Wobble");
        EF.shake.rgb(L, 6 * ctx.I);
        EF.fx(L, "ADBE Channel Blur", { "Red Blurriness": 6, "Blue Blurriness": 10, "Blur Dimensions": 2 }, "EF Bleed");
        EF.fx(L, "ADBE Noise2", { "Amount of Noise": 7 * ctx.I }, "EF Noise");
        EF.cc.lumetri(L, { fade: 25, csat: 80, con: 10, sharp: -20 });
        var S = EF.solid(ctx, "EF Scanlines", [0, 0, 0], s.t, s.d);
        EF.fx(S, "ADBE Venetian Blinds", { "Transition Completion": 55, "Direction": 0, "Width": 4 }, "EF Lines");
        S.blendingMode = BlendingMode.MULTIPLY; EF.tr(S, "ADBE Opacity").setValue(18);
    });
    reg("ov_vignette", "Vignette", "Dark soft vignette.", function (ctx) {
        var s = whole(ctx), L = EF.adj(ctx, "EF Vignette", s.t, s.d);
        EF.fx(L, "CS Vignette", { "Amount": Math.min(100, 70 * ctx.I), "Angle of View": 60 }, "EF Vignette");
    });
    reg("ov_letterbox", "Letterbox 2.39", "Cinematic black bars.", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Letterbox", [0, 0, 0], s.t, s.d), h = Math.round(ctx.W / 2.39);
        if (ctx.H > ctx.W) h = Math.round(ctx.H * 0.8); // vertical: slim bars top + bottom
        EF.addMask(L, EF.rect(ctx.cx, ctx.cy, ctx.W + 4, Math.min(ctx.H, h)), 0, MaskMode.SUBTRACT, "EF Window");
    });
    reg("ov_rgb", "RGB Split", "Static chromatic aberration.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF RGB Split", 0, ctx.comp.duration);
        for (var i = 0; i < Ls.length; i++) EF.shake.rgb(Ls[i], 10 * ctx.I);
    });
    reg("ov_dust", "Dust & Scratches", "Old film specks (12fps).", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Dust", [0, 0, 0], s.t, s.d);
        EF.fx(L, "ADBE Fractal Noise", { "Fractal Type": 6, "Contrast": 900, "Brightness": -260, "Scale": 60, "Complexity": 3, "Evolution": { x: "posterizeTime(12); time*4000" } }, "EF Specks");
        L.blendingMode = BlendingMode.SCREEN; EF.tr(L, "ADBE Opacity").setValue(70);
    });
    reg("ov_grunge", "Grunge Texture", "Dirty multiply texture.", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Grunge", [1, 1, 1], s.t, s.d);
        EF.fx(L, "ADBE Fractal Noise", { "Fractal Type": 9, "Noise Type": 1, "Contrast": 180, "Brightness": 40, "Scale": 140, "Complexity": 8, "Evolution": { x: "posterizeTime(8); time*200" } }, "EF Grunge Noise");
        L.blendingMode = BlendingMode.MULTIPLY; EF.tr(L, "ADBE Opacity").setValue(35 * ctx.I);
    });
    reg("ov_flash", "Flash Frame", "White flash at the playhead (4 frames).", function (ctx) {
        var L = EF.solid(ctx, "EF Flash Frame", [1, 1, 1], ctx.t, 5 * ctx.fd);
        EF.keys(EF.tr(L, "ADBE Opacity"), [[ctx.t, 100, [5, 5]], [ctx.t + 4 * ctx.fd, 0, [10, 70]]]);
        L.blendingMode = BlendingMode.ADD;
    });
    reg("ov_turb", "Turbulence Wobble", "Subtle living warp (like the 'turbulence' look).", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Turbulence", 0, ctx.comp.duration);
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "ADBE Turbulent Displace", { "Amount": 18 * ctx.I, "Size": 120, "Complexity": 2, "Evolution": { x: "time*120" }, "Pinning": 3 }, "EF Wobble");
    });
    reg("ov_rays", "Light Rays", "Rays bursting from the centre.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Light Rays", ctx.t, Math.max(ctx.dur, 1));
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "CC Light Rays", { "Intensity": 140 * ctx.I, "Center": [ctx.cx, ctx.cy * 0.8], "Radius": 60, "Warp Softness": 40 }, "EF Rays");
    });
    reg("ov_flare", "Lens Flare", "Animated lens flare sweep (add blend).", function (ctx) {
        var d = Math.max(ctx.dur, 1.5), L = EF.solid(ctx, "EF Lens Flare", [0, 0, 0], ctx.t, d);
        EF.fx(L, "ADBE Lens Flare", { "Flare Center": { k: [[ctx.t, [ctx.W * 0.1, ctx.H * 0.25], "easy"], [ctx.t + d, [ctx.W * 0.9, ctx.H * 0.35], "easy"]] }, "Flare Brightness": 120, "Lens Type": 1 }, "EF Flare");
        L.blendingMode = BlendingMode.ADD;
    });
    reg("ov_lightning", "Lightning Bolt", "Animated electric bolt (add blend).", function (ctx) {
        var d = Math.max(ctx.dur, 1), L = EF.solid(ctx, "EF Lightning", [0, 0, 0], ctx.t, d);
        EF.fx(L, "ADBE Lightning 2", { "Origin": [ctx.W * 0.2, 0], "Contextual Control": [ctx.W * 0.75, ctx.H], "Conductivity State": { x: "posterizeTime(12); time*20" }, "Core Radius": 3, "Glow Radius": 60, "Glow Color": [0.3, 0.6, 1, 1], "Forking": 0.4 }, "EF Bolt");
        L.blendingMode = BlendingMode.ADD;
        EF.tr(L, "ADBE Opacity").expression = "posterizeTime(15); random()>0.3?100:0";
    });
    reg("ov_sparkle", "Sparkles", "Floating star particles.", function (ctx) {
        var s = whole(ctx), L = EF.solid(ctx, "EF Sparkles", [0, 0, 0], s.t, s.d);
        EF.fx(L, "CC Particle World", { "Birth Rate": 0.6, "Longevity (sec)": 2.5, "Velocity": 0.15, "Gravity": -0.02, "Birth Size": 0.05, "Death Size": 0.02, "Max Opacity": 90, "Birth Color": [1, 1, 1, 1], "Death Color": [0.6, 0.8, 1, 1], "Radius X": 1.2, "Radius Y": 0.9, "Radius Z": 0.5 }, "EF Particles");
        L.blendingMode = BlendingMode.ADD;
    });
    reg("ov_rain", "Rain", "Native CC Rainfall over the comp.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Rain", 0, ctx.comp.duration);
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "CSRainfall", {}, "EF Rain");
    });
    reg("ov_snow", "Snow", "Native CC Snowfall over the comp.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Snow", 0, ctx.comp.duration);
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "CSSnowfall", {}, "EF Snow");
    });
    reg("ov_softedges", "Soft Edges", "Blurs the frame edges to focus the centre.", function (ctx) {
        var s = whole(ctx), L = EF.adj(ctx, "EF Soft Edges", s.t, s.d);
        EF.fx(L, "ADBE Gaussian Blur 2", { "Blurriness": 30 * ctx.I, "Repeat Edge Pixels": 1 }, "EF Edge Blur");
        EF.addMask(L, EF.ellipse(ctx.cx, ctx.cy, ctx.W * 0.42, ctx.H * 0.42), Math.round(ctx.W * 0.3), MaskMode.SUBTRACT, "EF Centre");
    });
    reg("ov_pixelsort", "Pixel Sort (Pro)", "AE Pixel Sorter 2 on an adjustment layer.", function (ctx) {
        if (!EF.hasFx("GG AEPixelSorter2")) throw new Error("AE Pixel Sorter 2 isn't installed.");
        EF.fx(EF.carriers(ctx, "EF Pixel Sort", ctx.t, ctx.dur)[0], "GG AEPixelSorter2", {}, "EF Pixel Sort");
    });
    reg("ov_glitchify", "Glitchify (Pro)", "Cinema Spice Glitchify on an adjustment layer.", function (ctx) {
        if (!EF.hasFx("CSpice Glitchify")) throw new Error("Glitchify isn't installed.");
        EF.fx(EF.carriers(ctx, "EF Glitchify", ctx.t, ctx.dur)[0], "CSpice Glitchify", {}, "EF Glitchify");
    });

    // your own overlay files (mp4/mov/png) from a folder you choose
    O.EXT = /\.(mp4|mov|webm|avi|png|jpg|jpeg|gif|psd)$/i;
    O.folder = function () { var p = EF.pref("overlayFolder", ""); return p ? new Folder(p) : null; };
    O.files = function () {
        var f = O.folder(), out = [];
        if (!f || !f.exists) return out;
        var walk = function (dir, depth) {
            var items = dir.getFiles();
            for (var i = 0; i < items.length; i++) {
                if (items[i] instanceof Folder) { if (depth < 3) walk(items[i], depth + 1); }
                else if (O.EXT.test(items[i].name)) out.push(items[i]);
            }
        };
        walk(f, 0);
        return out;
    };
    O.importFile = function (file, folderName) {
        var p = app.project, path = file.fsName;
        for (var i = 1; i <= p.numItems; i++) { var it = p.item(i); try { if (it.file && it.file.fsName === path) return it; } catch (e) { } }
        var item = p.importFile(new ImportOptions(file));
        item.parentFolder = EF.projectFolder(folderName);
        return item;
    };
    O.addOverlayFile = function (file, blend) {
        app.beginUndoGroup("EditForge: overlay");
        try {
            var ctx = EF.ctx(), item = O.importFile(file, "EditForge Overlays");
            var L = ctx.comp.layers.add(item);
            L.startTime = ctx.t;
            var sx = ctx.W / L.width * 100, sy = ctx.H / L.height * 100, s = Math.max(sx, sy);
            EF.tr(L, "ADBE Scale").setValue([s, s]);
            EF.tr(L, "ADBE Position").setValue([ctx.cx, ctx.cy]);
            L.blendingMode = blend || BlendingMode.SCREEN;
            EF.place(ctx, L); EF.tag(L, "Overlay");
            EF.status("✔ Added " + file.displayName);
        } catch (e) { alert("EditForge overlay: " + e.message); } finally { app.endUndoGroup(); }
    };
    EF.tabs.push(tab);
})();
