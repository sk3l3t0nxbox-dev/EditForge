// EditForge: time warps, velocity ramps, slow-mo (Twixtor / RSMB when Pro is on)
(function () {
    var V = EF.time = {};

    V.tr = function (L) {
        if (!L.canSetTimeRemapEnabled) throw new Error("'" + L.name + "' can't be time-remapped.");
        if (!L.timeRemapEnabled) L.timeRemapEnabled = true;
        return L.property("ADBE Time Remapping");
    };
    V.srcDur = function (L) { try { return L.source.duration; } catch (e) { return L.outPoint - L.startTime; } };

    // Re-map comp time [t1, t2] so the clip covers (t2-t1)*speed seconds of source there, then plays on at 1x.
    // ease: [outInfluence at t1, inInfluence at t2]. speed 0 = freeze, negative = reverse.
    V.retime = function (L, t1, t2, speed, ease, hold) {
        var oldOut = L.outPoint;
        var tr = V.tr(L), fd = L.containingComp.frameDuration;
        t1 = Math.max(t1, L.inPoint); t2 = Math.max(t2, t1 + fd);
        var v1 = tr.valueAtTime(t1, false);
        var end = V.srcDur(L) - fd;
        var v2 = EF.clamp(v1 + (t2 - t1) * speed, 0, end);
        for (var k = tr.numKeys; k >= 1; k--) if (tr.keyTime(k) > t1 - fd / 4) tr.removeKey(k);
        tr.setValueAtTime(t1, v1); tr.setValueAtTime(t2, v2);
        var t3 = t2 + Math.max(fd, end - v2);
        tr.setValueAtTime(t3, end);
        var k1 = tr.nearestKeyIndex(t1), k2 = tr.nearestKeyIndex(t2), k3 = tr.nearestKeyIndex(t3);
        for (var i = 1; i <= tr.numKeys; i++) tr.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        if (hold) tr.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
        else if (ease) {
            tr.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.BEZIER);
            tr.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.LINEAR);
            tr.setTemporalEaseAtKey(k1, [new KeyframeEase(0, 33)], [new KeyframeEase(0, EF.clamp(ease[0], 0.1, 100))]);
            tr.setTemporalEaseAtKey(k2, [new KeyframeEase(0, EF.clamp(ease[1], 0.1, 100))], [new KeyframeEase(1, 33)]);
            // setting ease touches both sides: put the outer sides back to linear so the clip resumes at 1x
            tr.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.BEZIER);
            tr.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.LINEAR);
            tr.setInterpolationTypeAtKey(tr.nearestKeyIndex(t3), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        }
        L.outPoint = Math.max(t2 + fd, Math.min(oldOut, t3));
        return t3;
    };

    var tab = { id: "time", label: "Time", items: [] };
    function velo(id, label, tip, speed, ease, hold, extra) {
        tab.items.push(EF.reg(id, label, tip + " Select clip(s); starts at the playhead and lasts 'Length'.", function (ctx) {
            var Ls = EF.selFootage(ctx, label);
            var sp = typeof speed === "function" ? speed(ctx) : speed;
            for (var i = 0; i < Ls.length; i++) {
                V.retime(Ls[i], ctx.t, ctx.t + ctx.dur, sp, ease, hold);
                if (extra) extra(Ls[i], ctx);
            }
        }));
    }
    var blend = function (L, ctx) { L.frameBlendingType = FrameBlendingType.PIXEL_MOTION; ctx.comp.frameBlending = true; };

    velo("tm_velocity", "Velocity (S-Curve)", "Classic edit velocity: slow → fast → slow.", function (c) { return 1 + 2.5 * c.I; }, [90, 90]);
    velo("tm_velohard", "Velocity Hard", "Extreme snap velocity (slow-mo ends, super fast middle).", function (c) { return 1 + 4.5 * c.I; }, [97, 97]);
    velo("tm_rampin", "Ramp Into Beat", "Accelerates into the end of the section.", function (c) { return 1 + 2 * c.I; }, [85, 0.1]);
    velo("tm_rampout", "Ramp Out Of Beat", "Starts fast, slows down.", function (c) { return 1 + 2 * c.I; }, [0.1, 85]);
    velo("tm_slowmo", "Slow-Mo Section", "Drops to slow motion (frame blending on).", function (c) { return EF.clamp(0.35 / c.I, 0.1, 0.9); }, [60, 60], false, blend);
    velo("tm_freeze", "Freeze Frame", "Holds the frame at the playhead for 'Length'.", 0, null, true);
    velo("tm_reverse", "Reverse Section", "Plays backwards for 'Length'.", -1, null);
    velo("tm_rewind", "Fast Rewind", "Snappy 3x rewind.", function (c) { return -3 * c.I; }, [70, 70]);

    tab.items.push(EF.reg("tm_stutter", "Stutter Repeat", "Repeats a short slice 3x (beat stutter) from the playhead.", function (ctx) {
        var Ls = EF.selFootage(ctx, "stutter"), fd = ctx.fd, m = Math.max(2, Math.round(ctx.n / 3)), reps = 3;
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i], tr = V.tr(L), t = Math.max(ctx.t, L.inPoint), v1 = tr.valueAtTime(t, false), end = V.srcDur(L) - fd;
            for (var k = tr.numKeys; k >= 1; k--) if (tr.keyTime(k) > t - fd / 4) tr.removeKey(k);
            for (var r = 0; r < reps; r++) {
                var a = t + r * m * fd, b = a + (m - 1) * fd;
                tr.setValueAtTime(a, v1); tr.setValueAtTime(b, v1 + (m - 1) * fd);
            }
            var tc = t + reps * m * fd, vc = v1 + m * fd;
            tr.setValueAtTime(tc, vc); var t3 = tc + Math.max(fd, end - vc); tr.setValueAtTime(t3, end);
            for (var j = 1; j <= tr.numKeys; j++) tr.setInterpolationTypeAtKey(j, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
            for (var r2 = 0; r2 < reps; r2++) tr.setInterpolationTypeAtKey(tr.nearestKeyIndex(t + r2 * m * fd + (m - 1) * fd), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
            L.outPoint = Math.min(L.outPoint, t3);
        }
    }));

    // --- constant slow-mo (Pixel Motion or Twixtor Pro)
    function slow(pct) {
        return function (ctx) {
            var Ls = EF.selFootage(ctx, "slow-mo"), pro = EF.usePro("Twixtor 45");
            for (var i = 0; i < Ls.length; i++) {
                var L = Ls[i], len = (L.outPoint - L.inPoint) * 100 / pct;
                // source time showing at the in point, so the slowed clip starts on the same frame
                var srcIn = L.timeRemapEnabled ? L.property("ADBE Time Remapping").valueAtTime(L.inPoint, false) : (L.inPoint - L.startTime) * 100 / L.stretch;
                V.tr(L); // lets the layer run longer than its source
                var fr = 30; try { fr = L.source.frameRate || ctx.fps; } catch (e) { fr = ctx.fps; }
                var frameExpr = "// frame shown = start frame + slowed elapsed time\n(" + EF.round(srcIn, 5) + " + (time - inPoint) * " + (pct / 100) + ") * " + EF.round(fr, 5);
                if (pro) {
                    EF.fx(L, "Twixtor 45", { "Input: Frame Rate": fr, "Time Remap Mode": 2, "Frame Num": { v: 0, x: frameExpr }, "Frame Interp": 3 }, "EF Twixtor");
                } else {
                    EF.fx(L, "ADBE Timewarp", { "Method": 3, "Adjust Time By": 2, "Source Frame": { v: 0, x: frameExpr } }, "EF Timewarp");
                }
                L.outPoint = Math.min(ctx.comp.duration, L.inPoint + len);
            }
            return pro ? "Twixtor Pro (set Input Frame Rate if wrong)" : "Timewarp Pixel Motion";
        };
    }
    tab.items.push(EF.reg("tm_slow50", "Smooth 50%", "Optical-flow slow-mo at 50% (Twixtor Pro if available).", slow(50)));
    tab.items.push(EF.reg("tm_slow25", "Smooth 25%", "Optical-flow slow-mo at 25%.", slow(25)));

    tab.items.push(EF.reg("tm_rsmb", "Motion Blur+", "Adds RSMB (Pro) or Pixel Motion Blur to the selected clips.", function (ctx) {
        var Ls = EF.selFootage(ctx, "motion blur");
        for (var i = 0; i < Ls.length; i++) {
            if (EF.usePro("Smart Motion Blur 3.x")) EF.fx(Ls[i], "Smart Motion Blur 3.x", { "Blur Amount": EF.clamp(0.6 * ctx.I, 0.1, 2) }, "EF RSMB");
            else EF.fx(Ls[i], "ADBE OFMotionBlur", { "Shutter Angle": 270 * ctx.I, "Shutter Samples": 8 }, "EF Pixel Blur");
        }
    }));
    tab.items.push(EF.reg("tm_blendon", "Frame Blend ON", "Pixel-motion frame blending on selected clips + comp switch.", function (ctx) {
        var Ls = EF.selFootage(ctx); for (var i = 0; i < Ls.length; i++) blend(Ls[i], ctx);
    }));
    tab.items.push(EF.reg("tm_echo", "Ghost Trails", "Echo trails behind movement.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Ghost Trails", ctx.t, ctx.dur);
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "ADBE Echo", { "Echo Time (seconds)": -ctx.fd, "Number Of Echoes": Math.round(4 + 4 * ctx.I), "Starting Intensity": 1, "Decay": 0.6, "Echo Operator": 5 }, "EF Echo");
    }));
    tab.items.push(EF.reg("tm_choppy", "Choppy 12fps", "Posterize time for a stop-motion feel.", function (ctx) {
        var Ls = EF.carriers(ctx, "EF Choppy", ctx.t, ctx.dur);
        for (var i = 0; i < Ls.length; i++) EF.fx(Ls[i], "ADBE Posterize Time", { "Frame Rate": 12 }, "EF Posterize");
    }));
    tab.items.push(EF.reg("tm_clear", "Reset Time", "Removes time remapping and EditForge time effects from selected clips.", function (ctx) {
        var Ls = EF.selFootage(ctx);
        for (var i = 0; i < Ls.length; i++) {
            var L = Ls[i];
            if (L.timeRemapEnabled) L.timeRemapEnabled = false;
            var fx = EF.fxParade(L);
            for (var k = fx.numProperties; k >= 1; k--) if (/^EF (Twixtor|Timewarp|RSMB|Pixel Blur|Echo|Posterize)/.test(fx.property(k).name)) fx.property(k).remove();
        }
    }));
    EF.tabs.push(tab);
})();
