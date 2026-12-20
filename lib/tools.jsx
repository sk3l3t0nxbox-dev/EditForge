// EditForge: everyday edit utilities.
(function () {
    var tab = { id: "tools", label: "Tools", items: [] };
    var reg = function (id, label, tip, fn) { tab.items.push(EF.reg(id, label, tip, fn)); };

    reg("tl_adj", "Adjustment @ Playhead", "New adjustment layer from the playhead, 'Length' frames long.", function (ctx) { EF.adj(ctx, "Adjustment", ctx.t, ctx.dur); });
    reg("tl_916", "Comp → 9:16", "Resize the comp to 1080x1920 (TikTok/Reels).", function (ctx) { ctx.comp.width = 1080; ctx.comp.height = 1920; });
    reg("tl_11", "Comp → 1:1", "Resize the comp to 1080x1080.", function (ctx) { ctx.comp.width = 1080; ctx.comp.height = 1080; });
    reg("tl_fit", "Fill Frame", "Scale selected layers to cover the comp and centre them.", function (ctx) {
        for (var i = 0; i < ctx.sel.length; i++) {
            var L = ctx.sel[i]; if (!(L instanceof AVLayer)) continue;
            var r = L.sourceRectAtTime(ctx.t, false), s = Math.max(ctx.W / r.width, ctx.H / r.height) * 100;
            EF.tr(L, "ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
            EF.tr(L, "ADBE Scale").setValue([s, s]); EF.tr(L, "ADBE Position").setValue([ctx.cx, ctx.cy]);
        }
    });
    reg("tl_mirror", "Mirror-Fill Edges", "Motion Tile with mirrored edges on selected layers (no black borders when shaking/zooming).", function (ctx) {
        for (var i = 0; i < ctx.sel.length; i++) if (!EF.getFx(ctx.sel[i], "EF Mirror")) EF.fx(ctx.sel[i], "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Mirror");
    });
    reg("tl_precomp", "Precompose", "Precompose selected layers (moves all attributes).", function (ctx) {
        if (!ctx.sel.length) throw new Error("Select layers.");
        var idx = []; for (var i = 0; i < ctx.sel.length; i++) idx.push(ctx.sel[i].index);
        ctx.comp.layers.precompose(idx, ctx.sel[0].name + " pre", true);
    });
    reg("tl_mb", "Motion Blur ON", "Enable motion blur on selected layers (all if none) + comp switch.", function (ctx) {
        var Ls = ctx.sel.length ? ctx.sel : []; if (!Ls.length) for (var i = 1; i <= ctx.comp.numLayers; i++) Ls.push(ctx.comp.layer(i));
        for (var j = 0; j < Ls.length; j++) try { Ls[j].motionBlur = true; } catch (e) { }
        ctx.comp.motionBlur = true;
    });
    reg("tl_split", "Split @ Playhead", "Split selected layers at the playhead.", function (ctx) {
        for (var i = 0; i < ctx.sel.length; i++) { var L = ctx.sel[i]; if (ctx.t > L.inPoint && ctx.t < L.outPoint) { var d = L.duplicate(); d.inPoint = ctx.t; L.outPoint = ctx.t; } }
    });
    reg("tl_freeze", "Freeze @ Playhead", "Freeze selected clips from the playhead on.", function (ctx) {
        for (var i = 0; i < ctx.sel.length; i++) {
            var L = ctx.sel[i]; if (!L.canSetTimeRemapEnabled) continue;
            var tr = EF.time.tr(L), v = tr.valueAtTime(ctx.t, false);
            for (var k = tr.numKeys; k >= 1; k--) if (tr.keyTime(k) > ctx.t) tr.removeKey(k);
            tr.setValueAtTime(ctx.t, v); tr.setInterpolationTypeAtKey(tr.nearestKeyIndex(ctx.t), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
        }
    });
    reg("tl_sequence", "Sequence Layers", "Butt selected layers end-to-end in selection order.", function (ctx) {
        var Ls = ctx.sel.slice(0); if (Ls.length < 2) throw new Error("Select 2+ layers in the order you want.");
        var t = Ls[0].outPoint;
        for (var i = 1; i < Ls.length; i++) { Ls[i].startTime += t - Ls[i].inPoint; t = Ls[i].outPoint; }
    });
    reg("tl_trimwa", "Comp → Work Area", "Trim the comp to the work area.", function (ctx) {
        var c = ctx.comp, s = c.workAreaStart, d = c.workAreaDuration;
        for (var i = 1; i <= c.numLayers; i++) c.layer(i).startTime -= s;
        c.duration = d; c.workAreaStart = 0; c.workAreaDuration = d;
    });
    reg("tl_clean", "Remove EF Layers", "Deletes every layer EditForge created in this comp.", function (ctx) {
        var n = 0;
        for (var i = ctx.comp.numLayers; i >= 1; i--) { var L = ctx.comp.layer(i); if (String(L.comment).indexOf(EF.TAG + ":") === 0) { L.remove(); n++; } }
        return n + " removed";
    });
    reg("tl_render", "Queue Render", "Adds this comp to the Render Queue (your default H.264/output module).", function (ctx) {
        app.project.renderQueue.items.add(ctx.comp);
        return "added to Render Queue";
    });
    EF.tabs.push(tab);
})();
