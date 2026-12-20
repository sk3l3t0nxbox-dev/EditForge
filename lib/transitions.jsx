// EditForge: transitions. Put the playhead ON the cut; the transition is centred on it and lasts "Length" frames.
(function () {
    var T = EF.trans = {};
    T.win = function (ctx) {
        var h = Math.max(2, Math.round(ctx.n / 2)) * ctx.fd;
        return { t0: ctx.t - h, tc: ctx.t, t1: ctx.t + h, pre: ctx.t - ctx.fd };
    };
    T.tile = function (L, out, mirror) { EF.fx(L, "ADBE Tile", { "Output Width": out || 300, "Output Height": out || 300, "Mirror Edges": mirror === false ? 0 : 1 }, "EF Tile"); };
    T.adj = function (ctx, name) { var w = T.win(ctx); return { L: EF.adj(ctx, "EF " + name, w.t0, w.t1 - w.t0), w: w }; };
    // envelope expression 0..1..0 peaking at the layer's middle
    T.ENV = "var t0=inPoint,t1=outPoint,tc=(t0+t1)/2;var e=Math.max(0,1-Math.abs(time-tc)/((t1-t0)/2));";

    function zoom(dirIn) {
        return function (ctx) {
            var a = T.adj(ctx, dirIn ? "Zoom In" : "Zoom Out"), L = a.L, w = a.w;
            var big = 100 + 160 * ctx.I, small = Math.max(25, 10000 / big);
            var A = dirIn ? big : small, B = dirIn ? small : big;
            T.tile(L, 400);
            EF.fx(L, "ADBE Geometry2", {
                "Uniform Scale": 0,
                "Scale Height": { k: [[w.t0, 100, [85, 33]], [w.pre, A, [0.1, 0.1, "hold"]], [w.tc, B, [0.1, 0.1]], [w.t1, 100, [33, 85]]] },
                "Scale Width": { x: "effect('EF Zoom')('Scale Height')" }
            }, "EF Zoom");
            EF.fx(L, "CC Radial Fast Blur", { "Amount": { k: [[w.t0, 0, [70, 33]], [w.tc, Math.min(95, 70 * ctx.I), [0.1, 0.1]], [w.t1, 0, [33, 70]]] }, "Zoom": 2 }, "EF Zoom Blur");
        };
    }
    function spin(dir) {
        return function (ctx) {
            var a = T.adj(ctx, "Spin"), L = a.L, w = a.w;
            T.tile(L, 300);
            EF.fx(L, "ADBE Geometry2", {
                "Rotation": { k: [[w.t0, 0, [85, 33]], [w.t1, 360 * dir, [33, 85]]] },
                "Uniform Scale": 0, "Scale Height": { k: [[w.t0, 100, "easy"], [w.tc, 100 + 40 * ctx.I, "easy"], [w.t1, 100, "easy"]] },
                "Scale Width": { x: "effect('EF Spin')('Scale Height')" }, "#10": 0, "Shutter Angle": 360
            }, "EF Spin");
        };
    }
    function slide(dx, dy, stretch, whip) {
        return function (ctx) {
            var a = T.adj(ctx, whip ? "Whip Pan" : "Slide"), L = a.L, w = a.w;
            T.tile(L, 300, false);
            var inf = whip ? 96 : 88;
            var props = {
                "Position": { k: [[w.t0, [ctx.cx, ctx.cy], [inf, 33]], [w.t1, [ctx.cx + dx * ctx.W, ctx.cy + dy * ctx.H], [33, inf]]] },
                "#10": 0, "Shutter Angle": 360, "Uniform Scale": 0
            };
            if (stretch) {
                var sk = { k: [[w.t0, 100, "easy"], [w.tc, 100 + 45 * ctx.I, "easy"], [w.t1, 100, "easy"]] };
                if (dx) { props["Scale Width"] = sk; props["Scale Height"] = 100; } else { props["Scale Height"] = sk; props["Scale Width"] = 100; }
            }
            if (whip) props["Rotation"] = { k: [[w.t0, 0, "easy"], [w.tc, -6 * dx - 6 * dy, "easy"], [w.t1, 0, "easy"]] };
            EF.fx(L, "ADBE Geometry2", props, "EF Slide");
        };
    }

    var tab = { id: "trans", label: "Transitions", items: [] };
    var reg = function (id, label, tip, fn) { tab.items.push(EF.reg(id, label, tip + " Playhead on the cut.", fn)); };

    reg("tr_zoomin", "Zoom In", "Accelerating zoom into the cut, next clip settles in.", zoom(true));
    reg("tr_zoomout", "Zoom Out", "Reverse zoom through the cut.", zoom(false));
    reg("tr_spinr", "Spin Right", "Full 360 spin with motion blur.", spin(1));
    reg("tr_spinl", "Spin Left", "Full -360 spin with motion blur.", spin(-1));
    reg("tr_slidel", "Slide Left", "Smooth wrap slide with heavy motion blur.", slide(-1, 0));
    reg("tr_slider", "Slide Right", "Smooth wrap slide to the right.", slide(1, 0));
    reg("tr_slideu", "Slide Up", "Vertical slide up.", slide(0, -1));
    reg("tr_slided", "Slide Down", "Vertical slide down.", slide(0, 1));
    reg("tr_stretchl", "Stretch Slide", "Slide left that stretches along the motion.", slide(-1, 0, true));
    reg("tr_whip", "Whip Pan", "Very fast whip with tilt and long blur.", slide(-1, 0, false, true));

    reg("tr_flashw", "Flash White", "White flash peaking on the cut.", function (ctx) {
        var w = T.win(ctx), L = EF.solid(ctx, "EF Flash White", [1, 1, 1], w.t0, w.t1 - w.t0);
        EF.tr(L, "ADBE Opacity").setValue(0);
        EF.keys(EF.tr(L, "ADBE Opacity"), [[w.t0, 0, [80, 10]], [w.tc, 100, [0.1, 0.1]], [w.t1, 0, [10, 70]]]);
        L.blendingMode = BlendingMode.ADD;
    });
    reg("tr_flashb", "Dip to Black", "Quick dip to black on the cut.", function (ctx) {
        var w = T.win(ctx), L = EF.solid(ctx, "EF Dip Black", [0, 0, 0], w.t0, w.t1 - w.t0);
        EF.keys(EF.tr(L, "ADBE Opacity"), [[w.t0, 0, [80, 10]], [w.tc, 100, [0.1, 0.1]], [w.t1, 0, [10, 70]]]);
    });
    reg("tr_exposure", "Exposure Flash", "Blown-out exposure flash with a small punch.", function (ctx) {
        var a = T.adj(ctx, "Exposure Flash"), L = a.L, w = a.w;
        T.tile(L, 200);
        EF.fx(L, "ADBE Geometry2", { "Uniform Scale": 0, "Scale Height": { k: [[w.t0, 100, "out"], [w.tc, 100 + 12 * ctx.I, [0.1, 0.1]], [w.t1, 100, [10, 80]]] }, "Scale Width": { x: "effect('EF Punch')('Scale Height')" } }, "EF Punch");
        EF.fx(L, "ADBE Exposure2", { "Exposure": { k: [[w.t0, 0, [80, 10]], [w.tc, 3.2 * ctx.I, [0.1, 0.1]], [w.t1, 0, [10, 75]]] } }, "EF Exposure");
    });
    reg("tr_blur", "Blur Dip", "Blur in and out of the cut with a soft push.", function (ctx) {
        var a = T.adj(ctx, "Blur Dip"), L = a.L, w = a.w;
        T.tile(L, 200);
        EF.fx(L, "ADBE Geometry2", { "Uniform Scale": 0, "Scale Height": { k: [[w.t0, 100, "easy"], [w.tc, 100 + 14 * ctx.I, "easy"], [w.t1, 100, "easy"]] }, "Scale Width": { x: "effect('EF Push')('Scale Height')" } }, "EF Push");
        EF.fx(L, "ADBE Gaussian Blur 2", { "Blurriness": { k: [[w.t0, 0, [75, 33]], [w.tc, 90 * ctx.I, [33, 33]], [w.t1, 0, [33, 75]]] }, "Repeat Edge Pixels": 1 }, "EF Blur");
    });
    reg("tr_glitch", "Glitch", "Slice displacement, jumps and RGB split around the cut.", function (ctx) {
        var a = T.adj(ctx, "Glitch"), L = a.L, I = ctx.I;
        EF.fx(L, "ADBE Wave Warp", {
            "Wave Type": 2, "Direction": 90, "Pinning": 1,
            "Wave Height": { x: "posterizeTime(15);" + T.ENV + "random(0," + Math.round(140 * I) + ")*e*(random()>0.25)" },
            "Wave Width": { x: "posterizeTime(15); random(30,300)" },
            "Phase": { x: "posterizeTime(15); random(0,360)" }
        }, "EF Slices");
        EF.fx(L, "ADBE Offset", { "Shift Center To": { x: "posterizeTime(12);" + T.ENV + "value+[random(-1,1)*" + Math.round(120 * I) + "*e*(random()>0.5),0]" } }, "EF Jump");
        EF.shake.rgb(L, 30 * I, "posterizeTime(15);" + T.ENV + "$V*e*random(0.5,1.5)");
    });
    reg("tr_warp", "Liquid Warp", "Turbulent warp + lens bulge through the cut.", function (ctx) {
        var a = T.adj(ctx, "Warp"), L = a.L, w = a.w;
        T.tile(L, 200);
        EF.fx(L, "ADBE Turbulent Displace", { "Amount": { k: [[w.t0, 0, "out"], [w.tc, 160 * ctx.I, "easy"], [w.t1, 0, "in"]] }, "Size": 140, "Complexity": 2, "Evolution": { x: "time*720" } }, "EF Warp");
        EF.fx(L, "ADBE Optics Compensation", { "Field Of View (FOV)": { k: [[w.t0, 0, "out"], [w.tc, Math.min(85, 45 * ctx.I), "easy"], [w.t1, 0, "in"]] } }, "EF Lens");
        EF.fx(L, "ADBE Geometry2", { "Uniform Scale": 0, "Scale Height": { k: [[w.t0, 100, "easy"], [w.tc, 100 + 45 * ctx.I, "easy"], [w.t1, 100, "easy"]] }, "Scale Width": { x: "effect('EF Warp Scale')('Scale Height')" } }, "EF Warp Scale");
    });
    reg("tr_shake", "Shake Transition", "Hard flash-shake landing on the cut.", function (ctx) {
        var w = T.win(ctx), L = EF.adj(ctx, "EF Shake Transition", w.t0, Math.max(w.t1 - w.t0, 14 * ctx.fd));
        EF.fx(L, "ADBE Tile", { "Output Width": 300, "Output Height": 300, "Mirror Edges": 1 }, "EF Tile");
        EF.fx(L, "ADBE Gaussian Blur 2", { "Blurriness": { k: [[w.t0, 0, "out"], [w.tc, 40 * ctx.I, [0.1, 0.1]], [w.tc + 4 * ctx.fd, 0, "in"]] }, "Repeat Edge Pixels": 1 }, "EF Pre Blur");
        EF.shake.impact(L, ctx, w.tc, { amp: 80, rot: 4, punch: 18, steps: 5, spacing: 2, flash: 2.2, rgb: 20 });
    });
    reg("tr_chromazoom", "Chroma Zoom", "Zoom-in with an RGB split burst.", function (ctx) {
        zoom(true)(ctx);
        var L = ctx.comp.layer(1);
        for (var i = 1; i <= ctx.comp.numLayers; i++) if (ctx.comp.layer(i).name === "EF Zoom In") { L = ctx.comp.layer(i); break; }
        L.name = "EF Chroma Zoom";
        EF.shake.rgb(L, 45 * ctx.I, T.ENV + "$V*e");
    });
    reg("tr_leak", "Light Leak", "Warm light leak washing over the cut.", function (ctx) {
        var w = T.win(ctx), d = Math.max(w.t1 - w.t0, 16 * ctx.fd), L = EF.solid(ctx, "EF Light Leak", [0, 0, 0], w.tc - d / 2, d);
        EF.overlay.leak(L, ctx);
        EF.keys(EF.tr(L, "ADBE Opacity"), [[w.tc - d / 2, 0, "out"], [w.tc, 100, "easy"], [w.tc + d / 2, 0, "in"]]);
    });

    // ---- reveal transitions on the INCOMING clip (selected layer, placed above the outgoing one)
    function extendBelow(ctx, L, tEnd) {
        try {
            var below = ctx.comp.layer(L.index + 1);
            if (below && below.outPoint < tEnd && below.outPoint >= L.inPoint - ctx.fd) below.outPoint = tEnd;
        } catch (e) { }
    }
    function reveal(name, maker, layerScale) {
        return function (ctx) {
            var Ls = ctx.sel; if (!Ls.length) throw new Error("Select the INCOMING clip (it must sit above the outgoing clip).");
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i], ts = (ctx.t > L.inPoint && ctx.t < L.outPoint) ? ctx.t : L.inPoint, te = ts + ctx.dur;
                var R = Math.sqrt(ctx.W * ctx.W + ctx.H * ctx.H) * 0.55;
                // mask is in layer space: convert comp centre to layer coordinates (assumes untransformed comp-size clip)
                var lw = L.width, lh = L.height, cx = lw / 2, cy = lh / 2, Rl = Math.sqrt(lw * lw + lh * lh) * 0.55;
                var m = maker(cx, cy, Rl, lw, lh);
                if (m.effect) EF.fx(L, m.effect, m.props(ts, te), "EF " + name);
                else EF.addMask(L, { k: [[ts, m.a, [80, 33]], [te, m.b, [33, 85]]] }, m.feather || 0, MaskMode.ADD, "EF " + name);
                if (layerScale) {
                    var sc = EF.tr(L, "ADBE Scale"), v = sc.value;
                    EF.keys(sc, [[ts, [v[0] * 1.18, v[1] * 1.18], "out"], [te, v, [33, 85]]]);
                }
                extendBelow(ctx, L, te);
            }
            return "outgoing clip extended if needed";
        };
    }
    reg("tr_circle", "Circle Reveal", "Incoming clip opens from a growing circle.", reveal("Circle", function (cx, cy, R) { return { a: EF.ellipse(cx, cy, 1, 1), b: EF.ellipse(cx, cy, R, R), feather: 60 }; }, true));
    reg("tr_diamond", "Diamond Zoom", "Diamond-shaped zoom reveal.", reveal("Diamond", function (cx, cy, R) { return { a: EF.poly(cx, cy, 1, 4), b: EF.poly(cx, cy, R * 1.45, 4) }; }, true));
    reg("tr_star", "Star Wipe", "Star-shaped reveal.", reveal("Star", function (cx, cy, R) { return { a: EF.star(cx, cy, 1, 0.45, 5), b: EF.star(cx, cy, R * 2.4, 0.45, 5) }; }, true));
    reg("tr_window", "Window Open", "Opens from a thin horizontal slit.", reveal("Window", function (cx, cy, R, w, h) { return { a: EF.rect(cx, cy, w, 2), b: EF.rect(cx, cy, w, h), feather: 20 }; }));
    reg("tr_linear", "Soft Wipe", "Feathered linear wipe.", reveal("Wipe", function () {
        return { effect: "ADBE Linear Wipe", props: function (a, b) { return { "Transition Completion": { k: [[a, 100, [80, 33]], [b, 0, [33, 80]]] }, "Wipe Angle": 270, "Feather": 250 }; } };
    }));
    reg("tr_clock", "Clock Wipe", "Radial clock-hand wipe.", reveal("Clock", function () {
        return { effect: "ADBE Radial Wipe", props: function (a, b) { return { "Transition Completion": { k: [[a, 100, [70, 33]], [b, 0, [33, 70]]] }, "Feather": 40 }; } };
    }));
    reg("tr_blinds", "Blinds", "Venetian blinds reveal.", reveal("Blinds", function () {
        return { effect: "ADBE Venetian Blinds", props: function (a, b) { return { "Transition Completion": { k: [[a, 100, [70, 33]], [b, 0, [33, 70]]] }, "Direction": 90, "Width": 60, "Feather": 4 }; } };
    }));
    EF.tabs.push(tab);
})();
