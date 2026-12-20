// EditForge: your existing .ffx preset packs - scanned, auto-categorised, searchable, favourites.
(function () {
    var P = EF.lib = {};
    P.CATS = [
        ["Shakes & Panning", /shake|twitch|wiggle|quake|jitter|panning|\bpan\b/],
        ["Zooms", /zoom|microwave/],
        ["Slides & Rotations", /slide|rotat|spin|swipe|whip|roll/],
        ["Transitions & Flashes", /transition|trans\b|flash|wipe|circle|dissolve|ripple|fade/],
        ["Time & Twixtor", /twixtor|timewarp|slow|frame ?blend|60fps|velocity|time ?remap|timeslice|smooth/],
        ["Color (CC)", /(^|[^a-z])cc([^a-z]|$)|cc\d|color|colour|grade|look|black ?(and|&) ?white|saturation|hydro|owl|jaws|ruby|miami|summer|film|bright|dark|clear|hard cc|sharp|elegant|magma|sulfur|glory|glue|gravel|squid|colorfull/],
        ["Text & Logos", /text|title|font|typ|logo|watermark|letter|word|saber/],
        ["Glitch & Distort", /glitch|rgb|chroma|omino|halftone|pixel|vhs|warp|distort|turbulen|ghost|wave|border/],
        ["Glow & Light", /glow|rays|light|bloom|shine|flare/]
    ];
    P.cat = function (s) {
        s = s.toLowerCase();
        for (var i = 0; i < P.CATS.length; i++) if (P.CATS[i][1].test(s)) return P.CATS[i][0];
        return "Other Effects";
    };
    P.defaultRoots = function () {
        var r = [], ae = Folder.appPackage ? Folder.appPackage.fsName : "";
        r.push(ae + "/Plug-ins");                                   // where your packs are now
        r.push(ae + "/Presets");                                    // Adobe's own presets (skipped by default)
        r.push(Folder.myDocuments.fsName + "/Adobe/After Effects 2026/User Presets");
        return r;
    };
    P.roots = function () {
        var saved = EF.pref("presetRoots", null);
        if (saved && saved.length) return saved;
        var d = P.defaultRoots();
        return [d[0], d[2]];
    };
    P.index = null;
    P.cacheFile = function () { return EF.dataFolder().fsName + "/presets.json"; };
    P.load = function () {
        if (P.index) return P.index;
        var s = EF.readText(P.cacheFile());
        try { P.index = s ? EF.json.parse(s) : null; } catch (e) { P.index = null; }
        if (!P.index) P.scan();
        return P.index;
    };
    P.scan = function () {
        var roots = P.roots(), out = [], seen = {};
        var walk = function (dir, rel, depth) {
            var items = dir.getFiles();
            for (var i = 0; i < items.length; i++) {
                var it = items[i];
                if (it instanceof Folder) { if (depth < 6) walk(it, rel ? rel + "/" + decodeURI(it.name) : decodeURI(it.name), depth + 1); }
                else if (/\.ffx$/i.test(it.name)) {
                    var name = decodeURI(it.name).replace(/\.ffx$/i, "");
                    var key = name.toLowerCase().replace(/\s*\(\d+\)$/, "");
                    var pack = rel ? rel.split("/")[0] : "(loose presets)";
                    var rec = { n: name, p: it.fsName, k: pack, c: P.cat(name + " " + rel) };
                    if (seen[key] !== undefined) { // "(1)" duplicate: keep the clean name
                        if (!/\(\d+\)$/.test(name)) out[seen[key]] = rec;
                        continue;
                    }
                    seen[key] = out.length; out.push(rec);
                }
            }
        };
        for (var r = 0; r < roots.length; r++) { var f = new Folder(roots[r]); if (f.exists) walk(f, "", 0); }
        out.sort(function (a, b) { return a.c < b.c ? -1 : a.c > b.c ? 1 : (a.n.toLowerCase() < b.n.toLowerCase() ? -1 : 1); });
        P.index = out;
        EF.writeText(P.cacheFile(), EF.json.stringify(out));
        return out;
    };
    P.lastKey = function (g, m) {
        for (var i = 1; i <= g.numProperties; i++) {
            var q = g.property(i);
            if (q.propertyType === PropertyType.PROPERTY) { try { if (q.numKeys) m = Math.max(m, q.keyTime(q.numKeys)); } catch (e) { } }
            else m = P.lastKey(q, m);
        }
        return m;
    };
    P.favs = function () { return EF.pref("favs", {}); };
    P.toggleFav = function (path) { var f = P.favs(); if (f[path]) delete f[path]; else f[path] = 1; EF.setPref("favs", f); };
    P.filter = function (q, cat, favOnly) {
        var idx = P.load(), out = [], favs = P.favs(), words = EF.trim(q || "").toLowerCase().split(/\s+/);
        for (var i = 0; i < idx.length; i++) {
            var e = idx[i];
            if (favOnly && !favs[e.p]) continue;
            if (cat && cat !== "All" && e.c !== cat) continue;
            var hay = (e.n + " " + e.k + " " + e.c).toLowerCase(), ok = true;
            for (var w = 0; w < words.length; w++) if (words[w] && hay.indexOf(words[w]) < 0) { ok = false; break; }
            if (ok) out.push(e);
        }
        return out;
    };
    // Apply preset: onto selected layers, or onto a new adjustment layer at the playhead (Length frames, or longer for CC).
    P.apply = function (entry) {
        app.beginUndoGroup("EditForge preset: " + entry.n);
        try {
            var ctx = EF.ctx(), f = new File(entry.p);
            if (!f.exists) throw new Error("File moved or deleted. Press Rescan.");
            var targets = [];
            if (ctx.target === "sel" && ctx.sel.length) targets = ctx.sel;
            else {
                var isCC = entry.c === "Color (CC)";
                var L = EF.adj(ctx, "FX " + entry.n, isCC ? 0 : ctx.t, isCC ? ctx.comp.duration : Math.max(ctx.dur, 2 * ctx.fd));
                targets = [L];
            }
            for (var s = 1; s <= ctx.comp.numLayers; s++) ctx.comp.layer(s).selected = false;
            for (var i = 0; i < targets.length; i++) targets[i].selected = true;
            var keepTime = ctx.comp.time;
            for (var j = 0; j < targets.length; j++) targets[j].applyPreset(f);
            ctx.comp.time = keepTime;
            // stretch our adjustment layer to cover the preset's own keyframes
            if (L && entry.c !== "Color (CC)") {
                var last = P.lastKey(L.property("ADBE Effect Parade"), 0);
                if (last > L.outPoint) L.outPoint = Math.min(ctx.comp.duration, last + ctx.fd);
            }
            EF.status("✔ " + entry.n + " → " + (targets.length > 1 ? targets.length + " layers" : targets[0].name));
        } catch (e) { alert("EditForge preset: " + e.message); } finally { app.endUndoGroup(); }
    };
})();
