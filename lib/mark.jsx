// EditForge: watermarks + edit decorations (search bar, user + song card, time slider, audio spectrum, VHS HUD)
(function () {
    var M = EF.mark = {};
    M.opts = { user: "username", song: "song name - artist", font: "Anton", pos: "Bottom Center", opacity: 80, size: 46 };
    M.POS = ["Bottom Center", "Bottom Right", "Bottom Left", "Top Left", "Top Right", "Top Center", "Center"];
    M.at = function (ctx, pos, pad) {
        var p = pad || Math.round(ctx.H * 0.06), x = ctx.cx, y = ctx.H - p;
        if (/Top/.test(pos)) y = p; if (/^Center$/.test(pos)) y = ctx.cy;
        if (/Left/.test(pos)) x = Math.round(ctx.W * 0.2); if (/Right/.test(pos)) x = Math.round(ctx.W * 0.8);
        return [x, y];
    };
    M.base = function (ctx, label, font, size, extra) {
        var o = M.opts;
        var L = EF.textLayer(ctx, o.user, { font: font || o.font, size: size || o.size, color: (extra && extra.color) || [1, 1, 1], stroke: extra && extra.stroke, strokeWidth: extra && extra.strokeWidth, fill: !(extra && extra.noFill), tracking: extra && extra.tracking, pos: M.at(ctx, o.pos) }, 0, ctx.comp.duration);
        L.name = "WM " + label + " @" + o.user;
        EF.tr(L, "ADBE Opacity").setValue(o.opacity);
        L.moveToBeginning();
        L.label = 11;
        return EF.tag(L, "Watermark");
    };
    var tab = { id: "mark", label: "Watermark", items: [], options: true };
    var reg = function (id, label, tip, fn) { tab.items.push(EF.reg(id, label, tip, fn)); };

    reg("wm_classic", "Classic", "Small clean watermark with soft shadow.", function (ctx) {
        var L = M.base(ctx, "Classic");
        EF.fx(L, "ADBE Drop Shadow", { "Opacity": 140, "Distance": 2, "Softness": 8 }, "EF Shadow");
    });
    reg("wm_signature", "Signature", "Handwritten signature that writes on.", function (ctx) {
        var L = M.base(ctx, "Signature", "Great Vibes", M.opts.size * 1.8);
        EF.fx(L, "ADBE Linear Wipe", { "Transition Completion": { k: [[0, 100, [60, 33]], [1.2, 0, [33, 80]]] }, "Wipe Angle": 270, "Feather": 60 }, "EF Write On");
        EF.fx(L, "ADBE Glo2", { "Glow Threshold": 50, "Glow Radius": 12, "Glow Intensity": 0.6 }, "EF Glow");
    });
    reg("wm_gothic", "Gothic", "Blackletter watermark (Raze style).", function (ctx) {
        var L = M.base(ctx, "Gothic", "UnifrakturCook", M.opts.size * 1.2);
        EF.fx(L, "ADBE Drop Shadow", { "Opacity": 200, "Distance": 4, "Softness": 10 }, "EF Shadow");
    });
    reg("wm_lightning", "Lightning Glow", "Electric blue glowing text that flickers.", function (ctx) {
        var L = M.base(ctx, "Lightning", "Permanent Marker", M.opts.size * 1.4, { color: [0.75, 0.95, 1] });
        // tinted glow: blue outer glow, text stays readable
        EF.fx(L, "ADBE Glo2", { "Glow Threshold": 30, "Glow Radius": 18, "Glow Intensity": { v: 1, x: "posterizeTime(12); random()>0.85 ? 0.3 : random(0.8,1.3)" }, "Glow Colors": 2, "Color A": [0.2, 0.7, 1, 1], "Color B": [0.1, 0.2, 1, 1], "Composite Original": 2 }, "EF Glow");
        if (EF.usePro("PEDG2")) EF.fx(L, "PEDG2", { "Radius": 120, "Exposure": { v: 0.3, x: "posterizeTime(12); random()>0.85 ? 0.1 : random(0.25,0.4)" }, "Threshold": 0.3 }, "EF Deep Glow");
        EF.fx(L, "ADBE Turbulent Displace", { "Amount": 12, "Size": 8, "Evolution": { x: "posterizeTime(12); time*500" } }, "EF Electric");
    });
    reg("wm_drip", "Melt Drip", "Dripping horror-style watermark.", function (ctx) {
        var L = M.base(ctx, "Drip", "Nosifer", M.opts.size * 1.1, { color: [0.9, 0.05, 0.1] });
        EF.fx(L, "ADBE Drop Shadow", { "Opacity": 200, "Distance": 3, "Softness": 6 }, "EF Shadow");
    });
    reg("wm_flicker", "Flicker", "Exposure flicker every few seconds.", function (ctx) {
        var L = M.base(ctx, "Flicker", "Teko", M.opts.size * 1.3, { tracking: 120 });
        EF.tr(L, "ADBE Opacity").expression = "posterizeTime(20); var c=time%4; c<0.4 ? (random()>0.5?value:value*0.2) : value";
        EF.fx(L, "ADBE Exposure2", { "Exposure": { v: 0, x: "posterizeTime(20); var c=time%4; c<0.4 ? random(0,2) : 0" } }, "EF Flicker");
    });
    reg("wm_outline", "Outline", "Hollow outline text.", function (ctx) {
        M.base(ctx, "Outline", "Archivo Black", M.opts.size * 1.1, { stroke: true, strokeWidth: 3, noFill: true });
    });
    reg("wm_bigcenter", "Big Faded", "Huge, very faint centred watermark (hard to crop).", function (ctx) {
        var o = M.opts, keep = o.pos, kop = o.opacity; o.pos = "Center"; o.opacity = 10;
        var L = M.base(ctx, "Big Faded", "Anton", Math.round(ctx.W / 9), { tracking: 40 });
        // keep it inside the frame whatever the name length
        var r = L.sourceRectAtTime(0, false), s = Math.min(100, ctx.W * 0.9 / r.width * 100);
        EF.tr(L, "ADBE Scale").setValue([s, s]);
        o.pos = keep; o.opacity = kop;
    });
    reg("wm_hop", "Corner Hop", "Jumps between corners every 3s so it can't be cropped.", function (ctx) {
        var L = M.base(ctx, "Corner Hop");
        var a = M.at(ctx, "Top Left"), b = M.at(ctx, "Top Right"), c = M.at(ctx, "Bottom Right"), d = M.at(ctx, "Bottom Left");
        EF.tr(L, "ADBE Position").expression = "var P=[[" + a.join(",") + "],[" + b.join(",") + "],[" + c.join(",") + "],[" + d.join(",") + "]]; P[Math.floor(time/3)%4]";
    });

    // --- decorations
    M.shapeLayer = function (ctx, name, start, dur) {
        var L = ctx.comp.layers.addShape(); L.name = name; EF.span(L, start, dur, ctx.comp); EF.place(ctx, L); return EF.tag(L, name);
    };
    // add a rectangle/ellipse group to a shape layer; returns the group's index name
    M.addShape = function (L, gname, kind, size, pos, fill, stroke, roundness) {
        var root = L.property("ADBE Root Vectors Group");
        var g = root.addProperty("ADBE Vector Group"); g.name = gname;
        var get = function () { return L.property("ADBE Root Vectors Group").property(gname).property("ADBE Vectors Group"); };
        var sh = get().addProperty(kind === "ellipse" ? "ADBE Vector Shape - Ellipse" : "ADBE Vector Shape - Rect");
        sh = get().property(1);
        sh.property(kind === "ellipse" ? "ADBE Vector Ellipse Size" : "ADBE Vector Rect Size").setValue(size);
        if (kind !== "ellipse" && roundness) get().property(1).property("ADBE Vector Rect Roundness").setValue(roundness);
        if (stroke) { get().addProperty("ADBE Vector Graphic - Stroke"); var st = get().property("ADBE Vector Graphic - Stroke"); st.property("ADBE Vector Stroke Color").setValue(stroke[0]); st.property("ADBE Vector Stroke Width").setValue(stroke[1]); }
        if (fill) { get().addProperty("ADBE Vector Graphic - Fill"); var fl = get().property("ADBE Vector Graphic - Fill"); fl.property("ADBE Vector Fill Color").setValue(fill); }
        L.property("ADBE Root Vectors Group").property(gname).property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue(pos || [0, 0]);
        return gname;
    };
    M.groupTr = function (L, gname, key) { return L.property("ADBE Root Vectors Group").property(gname).property("ADBE Vector Transform Group").property(key); };

    reg("wm_search", "Search Bar", "Search bar that types your username (great ending). Starts at the playhead, 3s.", function (ctx) {
        var t = ctx.t, d = 3, w = Math.round(ctx.W * 0.72), h = Math.round(ctx.W * 0.11), user = M.opts.user;
        var S = M.shapeLayer(ctx, "EF Search Bar", t, d);
        M.addShape(S, "Bar", "rect", [w, h], [0, 0], [1, 1, 1, 1], [[0.85, 0.85, 0.85, 1], 4], h / 2);
        M.addShape(S, "Lens", "ellipse", [h * 0.36, h * 0.36], [w / 2 - h * 0.62, -h * 0.05], null, [[0.2, 0.2, 0.2, 1], 6]);
        EF.tr(S, "ADBE Position").setValue([ctx.cx, ctx.cy]);
        EF.keys(EF.tr(S, "ADBE Scale"), [[t, [0, 0, 100], [10, 10]], [t + 0.35, [105, 105, 100], [50, 50]], [t + 0.5, [100, 100, 100], [50, 80]], [t + d - 0.6, [100, 100, 100], "easy"], [t + d - 0.45, [94, 94, 100], "easy"], [t + d - 0.3, [100, 100, 100], "easy"]]);
        var T = EF.textLayer(ctx, user, { font: "Poppins", size: Math.round(h * 0.42), color: [0.1, 0.1, 0.1], justify: ParagraphJustification.LEFT_JUSTIFY, pos: [ctx.cx - w / 2 + h * 0.5, ctx.cy + h * 0.15] }, t, d);
        T.name = "EF Search Text";
        EF.tr(T, "ADBE Anchor Point").setValue([0, 0]);
        T.property("ADBE Text Properties").property("ADBE Text Document").expression =
            "var s='" + user.replace(/'/g, "\\'") + "', t=time-inPoint-0.5; var n=Math.max(0,Math.min(s.length,Math.floor(t*14)));\nvar cur=(Math.floor(time*2.5)%2==0)?'|':' ';\ns.substr(0,n)+cur";
        // parent first, then position in the bar's own space (parenting from a script doesn't compensate)
        T.parent = S;
        EF.tr(T, "ADBE Position").setValue([-w / 2 + h * 0.5, h * 0.15]);
        EF.tr(T, "ADBE Opacity").expression = "thisComp.layer('" + S.name + "').transform.opacity";
        EF.keys(EF.tr(S, "ADBE Opacity"), [[t + d - 0.25, 100, "easy"], [t + d, 0, "easy"]]);
        EF.fx(S, "ADBE Drop Shadow", { "Opacity": 120, "Distance": 6, "Softness": 25 }, "EF Shadow");
        S.moveToBeginning(); T.moveToBeginning();
    });

    reg("wm_usersong", "User + Song", "Top-left username + song card with progress bar & timestamps (whole comp).", function (ctx) {
        var c = ctx.comp, pad = Math.round(ctx.W * 0.06), small = Math.round(ctx.W * 0.028), D = c.duration;
        var U = EF.textLayer(ctx, M.opts.user, { font: "Poppins", size: small * 1.3, color: [1, 1, 1], justify: ParagraphJustification.LEFT_JUSTIFY }, 0, D);
        U.name = "EF User"; EF.tr(U, "ADBE Anchor Point").setValue([0, 0]); EF.tr(U, "ADBE Position").setValue([pad, pad + small]);
        var S = EF.textLayer(ctx, M.opts.song, { font: "Poppins", size: small, color: [1, 1, 1], justify: ParagraphJustification.LEFT_JUSTIFY }, 0, D);
        S.name = "EF Song"; EF.tr(S, "ADBE Anchor Point").setValue([0, 0]); EF.tr(S, "ADBE Position").setValue([pad, ctx.H - pad * 1.7]); EF.tr(S, "ADBE Opacity").setValue(85);
        M.progress(ctx, pad, ctx.H - pad * 1.15, ctx.W - pad * 2);
        var Ls = [U, S]; for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "ADBE Drop Shadow", { "Opacity": 120, "Distance": 2, "Softness": 10 }, "EF Shadow");
    });
    M.progress = function (ctx, x, y, w) {
        var D = ctx.comp.duration, small = Math.round(ctx.W * 0.022);
        var P = M.shapeLayer(ctx, "EF Progress Bar", 0, D);
        EF.tr(P, "ADBE Position").setValue([x, y]);
        M.addShape(P, "Track", "rect", [w, 6], [w / 2, 0], [1, 1, 1, 1], null, 3);
        M.addShape(P, "Fill", "rect", [w, 6], [w / 2, 0], [1, 1, 1, 1], null, 3);
        M.addShape(P, "Knob", "ellipse", [18, 18], [0, 0], [1, 1, 1, 1]);
        P.property("ADBE Root Vectors Group").property("Track").property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity").setValue(35);
        var prog = "var p=linear(time,inPoint,outPoint,0,1);";
        M.groupTr(P, "Fill", "ADBE Vector Anchor").setValue([-w / 2, 0]);
        M.groupTr(P, "Fill", "ADBE Vector Position").setValue([0, 0]);
        M.groupTr(P, "Fill", "ADBE Vector Scale").expression = prog + "[p*100,100]";
        M.groupTr(P, "Knob", "ADBE Vector Position").expression = prog + "[p*" + w + ",0]";
        var mk = function (name, expr, px, just) {
            var T = EF.textLayer(ctx, "0:00", { font: "Poppins", size: small, color: [1, 1, 1], justify: just }, 0, D);
            T.name = name; EF.tr(T, "ADBE Anchor Point").setValue([0, 0]); EF.tr(T, "ADBE Position").setValue([px, y + small * 1.8]);
            T.property("ADBE Text Properties").property("ADBE Text Document").expression = "function f(s){s=Math.max(0,Math.floor(s));var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r;}\n" + expr;
            return T;
        };
        mk("EF Time Elapsed", "f(time)", x, ParagraphJustification.LEFT_JUSTIFY);
        mk("EF Time Left", "'-'+f(thisComp.duration-time)", x + w, ParagraphJustification.RIGHT_JUSTIFY);
        return P;
    };
    reg("wm_slider", "Time Slider", "Progress bar + elapsed/remaining time along the bottom.", function (ctx) {
        var pad = Math.round(ctx.W * 0.07);
        M.progress(ctx, pad, ctx.H - pad * 1.3, ctx.W - pad * 2);
    });
    reg("wm_spectrum", "Audio Spectrum", "Audio-reactive bars from the selected audio layer.", function (ctx) {
        var A = null; for (var i = 0; i < ctx.sel.length; i++) if (ctx.sel[i].hasAudio) { A = ctx.sel[i]; break; }
        if (!A) throw new Error("Select the audio/music layer first.");
        var L = EF.solid(ctx, "EF Audio Spectrum", [0, 0, 0], 0, ctx.comp.duration);
        EF.fx(L, "ADBE AudSpect", { "Audio Layer": A.index, "Start Point": [ctx.W * 0.1, ctx.H * 0.86], "End Point": [ctx.W * 0.9, ctx.H * 0.86], "Frequency bands": 48, "Maximum Height": ctx.H * 0.12, "Thickness": 6, "Inside Color": [1, 1, 1, 1], "Outside Color": [0.6, 0.8, 1, 1], "Side Options": 1, "Display Options": 1 }, "EF Spectrum");
        EF.fx(L, "ADBE Glo2", { "Glow Threshold": 40, "Glow Radius": 20, "Glow Intensity": 0.8 }, "EF Glow");
        L.moveToBeginning();
    });
    reg("wm_vhs", "VHS HUD", "PLAY / REC / timestamp overlay (pair with Overlays › VHS).", function (ctx) {
        var D = ctx.comp.duration, s = Math.round(ctx.W * 0.045), pad = Math.round(ctx.W * 0.07);
        var mk = function (txt, x, y, just, name) {
            var T = EF.textLayer(ctx, txt, { font: "VT323", size: s, color: [1, 1, 1], justify: just }, 0, D);
            T.name = name; EF.tr(T, "ADBE Anchor Point").setValue([0, 0]); EF.tr(T, "ADBE Position").setValue([x, y]);
            EF.fx(T, "ADBE Drop Shadow", { "Opacity": 160, "Distance": 3, "Softness": 2 }, "EF Shadow");
            return T;
        };
        mk("PLAY ▶", pad, pad + s, ParagraphJustification.LEFT_JUSTIFY, "EF VHS Play");
        var R = mk("● REC", ctx.W - pad, pad + s, ParagraphJustification.RIGHT_JUSTIFY, "EF VHS Rec");
        EF.tr(R, "ADBE Opacity").expression = "Math.floor(time*1.5)%2==0 ? 100 : 0";
        var TS = mk("00:00:00", pad, ctx.H - pad, ParagraphJustification.LEFT_JUSTIFY, "EF VHS Time");
        TS.property("ADBE Text Properties").property("ADBE Text Document").expression = "timeToTimecode(time, 30, false).replace(/;/g,':')";
        mk("SP", ctx.W - pad, ctx.H - pad, ParagraphJustification.RIGHT_JUSTIFY, "EF VHS SP");
    });
    EF.tabs.push(tab);
})();
