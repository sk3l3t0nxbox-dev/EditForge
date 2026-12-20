// EditForge: color correction looks. Built from Lumetri + native effects so every slider stays editable.
// The CC adjustment layer's Opacity = look intensity.
(function () {
    // Lumetri parameter indices (AE 2026): 15 Temp, 16 Tint, 17 Sat, 20 Exposure, 21 Contrast, 22 Highlights,
    // 23 Shadows, 24 Whites, 25 Blacks, 41 Faded Film, 42 Sharpen, 43 Vibrance, 44 Sat(creative), 111 Vignette Amt
    var LUM = { temp: 15, tint: 16, sat: 17, exp: 20, con: 21, hi: 22, sh: 23, wh: 24, bl: 25, fade: 41, sharp: 42, vib: 43, csat: 44, vig: 111, vigMid: 112, vigFeather: 114 };
    EF.cc = {};
    EF.cc.lumetri = function (L, o) {
        var fx = EF.fx(L, "ADBE Lumetri", null, "EF Lumetri"), props = {};
        for (var k in o) if (o.hasOwnProperty(k) && LUM[k]) props["#" + LUM[k]] = o[k];
        EF.set(EF.getFx(L, "EF Lumetri"), props);
    };
    var LOOKS = [
        ["cc_clean", "Clean Pop", "Crisp, punchy, natural.", { con: 25, hi: -20, sh: 15, vib: 25, sharp: 25 }, []],
        ["cc_hq", "HQ Sharp", "Detail boost for upscaled/Topaz clips.", { con: 15, sharp: 60, vib: 15 }, [["ADBE Unsharp Mask2", { "Amount": 60, "Radius": 1.2 }]]],
        ["cc_sports", "Sports Contrast", "Hard contrast, deep blacks, saturated kits.", { con: 45, hi: -25, sh: -10, bl: -25, wh: 15, vib: 35, sharp: 35, vig: -1.2 }, []],
        ["cc_teal", "Teal & Orange", "Cinematic split tone.", { con: 25, hi: -15, temp: 5, vib: 15 }, [["ADBE Color Balance 2", { "Shadow Blue Balance": 25, "Shadow Red Balance": -15, "Shadow Green Balance": 5, "Highlight Red Balance": 18, "Highlight Blue Balance": -18, "Preserve Luminosity": 1 }]]],
        ["cc_moody", "Dark Moody", "Low-key, desaturated, crushed shadows.", { exp: -0.35, con: 30, hi: -35, sh: -20, bl: -30, csat: 80, fade: 8, vig: -2 }, []],
        ["cc_gold", "Warm Gold", "Golden-hour warmth.", { temp: 28, tint: 6, con: 15, hi: -10, vib: 20 }, []],
        ["cc_cold", "Cold Blue", "Icy cool grade.", { temp: -32, tint: -4, con: 20, csat: 85 }, [["ADBE Color Balance 2", { "Shadow Blue Balance": 20, "Preserve Luminosity": 1 }]]],
        ["cc_bw", "B&W Crush", "High-contrast black & white.", { sat: 0, con: 60, bl: -40, wh: 25, sharp: 30, vig: -1.5 }, []],
        ["cc_bwsoft", "B&W Soft", "Soft filmic monochrome.", { sat: 0, con: 10, fade: 25, hi: -20 }, []],
        ["cc_film", "Film Fade", "Lifted blacks, faded film.", { fade: 35, con: -5, csat: 85, temp: 6 }, [["ADBE Noise2", { "Amount of Noise": 3 }]]],
        ["cc_vintage", "Vintage", "Warm, faded, vignetted, grainy.", { fade: 40, temp: 18, csat: 70, vig: -2.5 }, [["ADBE Tint", { "Map Black To": [0.12, 0.06, 0.02, 1], "Map White To": [1, 0.96, 0.86, 1], "Amount to Tint": 25 }], ["ADBE Noise2", { "Amount of Noise": 5 }]]],
        ["cc_neon", "Neon Night", "Magenta / cyan night glow.", { con: 30, vib: 40, temp: -12, tint: 25 }, [["ADBE Glo2", { "Glow Threshold": 78, "Glow Radius": 50, "Glow Intensity": 0.3 }]]],
        ["cc_bleach", "Bleach Bypass", "Silvery, contrasty, low saturation.", { con: 50, csat: 45, hi: -10, sharp: 30 }, []],
        ["cc_pastel", "Soft Pastel", "Bright airy pastel.", { exp: 0.3, con: -15, fade: 20, csat: 85, temp: 5, tint: 10 }, []],
        ["cc_orton", "Dreamy Glow", "Orton-style soft bloom.", { con: 10, vib: 15 }, [["ADBE Glo2", { "Glow Threshold": 68, "Glow Radius": 90, "Glow Intensity": 0.25 }]]],
        ["cc_red", "Red Pop", "Everything grey except reds.", {}, [["ADBE Leave Color", { "Amount to Decolor": 100, "Color To Leave": [0.85, 0.05, 0.05, 1], "Tolerance": 28, "Edge Softness": 15, "Match colors": 2 }]]],
        ["cc_blue", "Blue Pop", "Everything grey except blues.", {}, [["ADBE Leave Color", { "Amount to Decolor": 100, "Color To Leave": [0.05, 0.25, 0.9, 1], "Tolerance": 30, "Edge Softness": 15, "Match colors": 2 }]]],
        ["cc_matrix", "Green Matrix", "Green-tinted digital look.", { con: 25, csat: 70 }, [["ADBE Color Balance 2", { "Midtone Green Balance": 25, "Shadow Green Balance": 15, "Highlight Red Balance": -10, "Preserve Luminosity": 1 }]]]
    ];
    var tab = { id: "color", label: "Color", items: [] };
    for (var i = 0; i < LOOKS.length; i++) (function (d) {
        tab.items.push(EF.reg(d[0], d[1], d[2] + " Adjustment layer: opacity = strength.", function (ctx) {
            var full = (ctx.target !== "sel");
            var Ls = full ? [EF.adj(ctx, "EF CC " + d[1], 0, ctx.comp.duration)] : EF.carriers(ctx, "EF CC " + d[1], 0, ctx.comp.duration);
            for (var j = 0; j < Ls.length; j++) {
                var L = Ls[j], lum = {};
                for (var k in d[3]) if (d[3].hasOwnProperty(k)) lum[k] = (k === "sat" || k === "csat") ? 100 + (d[3][k] - 100) * ctx.I : d[3][k] * ctx.I;
                var hasLum = false; for (var q in lum) hasLum = true;
                if (hasLum) EF.cc.lumetri(L, lum);
                for (var e = 0; e < d[4].length; e++) EF.fx(L, d[4][e][0], d[4][e][1], "EF " + d[1] + " " + (e + 1));
            }
            return full ? "on a full-length adjustment layer" : "";
        }));
    })(LOOKS[i]);
    tab.items.push(EF.reg("cc_deepglow", "Deep Glow Bloom", "Deep Glow 2 (Pro) or native glow bloom over everything.", function (ctx) {
        var L = EF.adj(ctx, "EF Bloom", 0, ctx.comp.duration);
        if (EF.usePro("PEDG2")) EF.fx(L, "PEDG2", { "Radius": 600, "Exposure": 0.18 * ctx.I, "Threshold": 0.7 }, "EF Deep Glow");
        else EF.fx(L, "ADBE Glo2", { "Glow Threshold": 70, "Glow Radius": 80, "Glow Intensity": 0.3 * ctx.I }, "EF Glow");
    }));
    EF.tabs.push(tab);
})();
