// EditForge: SFX library, beat detection -> markers, apply effects on markers, cut clips to the beat.
(function () {
    var A = EF.audio = {};
    A.EXT = /\.(wav|mp3|aif|aiff|m4a|ogg|flac)$/i;
    // Sound roots, all relative to the plugin folder so it can be zipped and sent as one folder:
    //   assets/sfx          -> "Whooshes", "Impacts", ...
    //   assets/Edit Audios  -> "Songs: Trending Songs", "Songs: Full Videos"
    //   + an optional extra folder of your own ("+ My folder") -> "My: ..."
    A.roots = function () {
        var r = [{ f: new Folder(EF.root.fsName + "/assets/sfx"), pre: "", top: "General" },
                 { f: new Folder(EF.root.fsName + "/assets/Edit Audios"), pre: "Songs: ", top: "Songs" }];
        var u = EF.pref("sfxFolder", "");
        if (u && !/Edit Audios$/i.test(u)) r.push({ f: new Folder(u), pre: "My: ", top: "My Sounds" }); // old Edit Audios path is now built in
        return r;
    };
    // [{name, cat, file}]
    A.list = function () {
        var out = [], roots = A.roots();
        for (var i = 0; i < roots.length; i++) {
            var R = roots[i];
            if (!R.f.exists) continue;
            var walk = function (dir, cat, depth) {
                var items = dir.getFiles();
                for (var k = 0; k < items.length; k++) {
                    var it = items[k];
                    if (it instanceof Folder) { if (depth < 3) walk(it, R.pre + decodeURI(it.name), depth + 1); }
                    else if (A.EXT.test(it.name)) out.push({ name: decodeURI(it.name).replace(A.EXT, ""), cat: cat, file: it });
                }
            };
            walk(R.f, R.top, 0);
        }
        return out;
    };
    A.preview = function (file) { try { file.execute(); } catch (e) { alert("Can't preview: " + e.message); } };
    A.add = function (file) {
        app.beginUndoGroup("EditForge: add SFX");
        try {
            var ctx = EF.ctx(), item = EF.overlay.importFile(file, "EditForge SFX");
            var L = ctx.comp.layers.add(item);
            L.startTime = ctx.t; L.moveToEnd(); L.label = 14; EF.tag(L, "SFX");
            EF.status("✔ SFX " + decodeURI(file.name) + " at " + EF.round(ctx.t, 2) + "s");
        } catch (e) { alert("EditForge SFX: " + e.message); } finally { app.endUndoGroup(); }
    };

    // --- beat detection: Convert Audio to Keyframes, then onset peak-picking
    A.detect = function (ctx, sens, minGapFrames) {
        var src = null;
        for (var i = 0; i < ctx.sel.length; i++) if (ctx.sel[i].hasAudio) { src = ctx.sel[i]; break; }
        if (!src) throw new Error("Select the music layer first.");
        var c = ctx.comp;
        for (var s = 1; s <= c.numLayers; s++) c.layer(s).selected = false;
        src.selected = true;
        c.openInViewer();
        app.executeCommand(app.findMenuCommandId("Convert Audio to Keyframes"));
        var amp = null;
        for (var j = 1; j <= c.numLayers; j++) if (c.layer(j).name === "Audio Amplitude") { amp = c.layer(j); break; }
        if (!amp) throw new Error("AE couldn't convert the audio (is the layer muted or outside the work area?).");
        var p = amp.property("ADBE Effect Parade").property("Both Channels").property(1);
        var n = p.numKeys, v = [], t = [];
        for (var k = 1; k <= n; k++) { v.push(p.keyValue(k)); t.push(p.keyTime(k)); }
        amp.remove();
        src.selected = true;
        // onset = rise over the short past window; threshold = mean + sens*std of positive onsets
        var on = [], W = 3;
        for (var a = 0; a < n; a++) {
            var past = 0, cnt = 0;
            for (var b = Math.max(0, a - W); b < a; b++) { past += v[b]; cnt++; }
            on.push(cnt ? Math.max(0, v[a] - past / cnt) : 0);
        }
        var mean = 0, sd = 0; for (var q = 0; q < n; q++) mean += on[q]; mean /= Math.max(1, n);
        for (var r = 0; r < n; r++) sd += (on[r] - mean) * (on[r] - mean); sd = Math.sqrt(sd / Math.max(1, n));
        var thr = mean + sens * sd, beats = [], last = -1e9, gap = minGapFrames * ctx.fd;
        for (var x = 1; x < n - 1; x++) {
            if (on[x] > thr && on[x] >= on[x - 1] && on[x] >= on[x + 1] && t[x] - last >= gap) { beats.push(t[x]); last = t[x]; }
        }
        var mp = src.property("ADBE Marker");
        for (var m = mp.numKeys; m >= 1; m--) if (mp.keyValue(m).comment === "beat") mp.removeKey(m);
        for (var y = 0; y < beats.length; y++) mp.setValueAtTime(beats[y], new MarkerValue("beat"));
        return beats.length;
    };

    var tab = { id: "audio", label: "Audio & Beats", items: [], options: true };
    A.sens = 1.6; A.gap = 6; A.applyId = "shake_impact";
    tab.items.push(EF.reg("au_detect", "Detect Beats", "Adds 'beat' markers on the selected music layer (Sensitivity: lower = more beats).", function (ctx) {
        return A.detect(ctx, A.sens, A.gap) + " beats marked";
    }));
    tab.items.push(EF.reg("au_marker", "Marker Here", "Adds a beat marker at the playhead on the selected layer.", function (ctx) {
        if (!ctx.sel.length) throw new Error("Select a layer.");
        ctx.sel[0].property("ADBE Marker").setValueAtTime(ctx.t, new MarkerValue("beat"));
    }));
    tab.items.push(EF.reg("au_clear", "Clear Beats", "Removes 'beat' markers from selected layers.", function (ctx) {
        for (var i = 0; i < ctx.sel.length; i++) {
            var mp = ctx.sel[i].property("ADBE Marker");
            for (var m = mp.numKeys; m >= 1; m--) if (mp.keyValue(m).comment === "beat") mp.removeKey(m);
        }
    }));
    tab.items.push(EF.reg("au_apply", "Apply On Every Marker", "Runs the chosen effect at each marker of the selected layer (or comp markers).", function (ctx) {
        var times = EF.markerTimes(ctx);
        if (!times.length) throw new Error("No markers found. Run Detect Beats or add markers first.");
        var a = EF.actions[A.applyId], keepTarget = ctx.target;
        for (var i = 0; i < times.length; i++) a.fn(EF.ctx({ t: times[i], sel: [], target: "adj" }));
        return times.length + " × " + a.label;
    }));
    tab.items.push(EF.reg("au_cut", "Cut Clip On Beats", "Splits the selected clip at every marker of the music layer (select clip + music).", function (ctx) {
        var music = null, clip = null;
        for (var i = 0; i < ctx.sel.length; i++) { var L = ctx.sel[i]; if (L.property("ADBE Marker").numKeys) music = music || L; }
        for (var j = 0; j < ctx.sel.length; j++) if (ctx.sel[j] !== music && ctx.sel[j] instanceof AVLayer) { clip = ctx.sel[j]; break; }
        if (!music || !clip) throw new Error("Select the clip AND the music layer that has beat markers.");
        var mp = music.property("ADBE Marker"), cuts = [];
        for (var k = 1; k <= mp.numKeys; k++) { var t = mp.keyTime(k); if (t > clip.inPoint + ctx.fd && t < clip.outPoint - ctx.fd) cuts.push(t); }
        var cur = clip, n = 0;
        for (var c = 0; c < cuts.length; c++) {
            var d = cur.duplicate(); d.inPoint = cuts[c]; cur.outPoint = cuts[c]; cur = d; n++;
        }
        return n + " cuts";
    }));
    tab.items.push(EF.reg("au_sync", "Sync Clips To Beats", "Lays the selected clips one after another, each starting on the next marker of the music layer.", function (ctx) {
        var music = null, clips = [];
        for (var i = 0; i < ctx.sel.length; i++) { var L = ctx.sel[i]; if (!music && L.hasAudio && L.property("ADBE Marker").numKeys && !L.hasVideo) music = L; }
        for (var j = 0; j < ctx.sel.length; j++) if (ctx.sel[j] !== music && ctx.sel[j].hasVideo) clips.push(ctx.sel[j]);
        if (!music) for (var q = 0; q < ctx.sel.length; q++) if (ctx.sel[q].property("ADBE Marker").numKeys) { music = ctx.sel[q]; break; }
        if (!music || !clips.length) throw new Error("Select the clips AND the music layer with beat markers.");
        clips.sort(function (a, b) { return b.index - a.index; }); // bottom layer first
        var mp = music.property("ADBE Marker"), times = [];
        for (var k = 1; k <= mp.numKeys; k++) if (mp.keyTime(k) >= ctx.t - 0.001) times.push(mp.keyTime(k));
        for (var c = 0; c < clips.length && c < times.length; c++) {
            var cl = clips[c], dur = cl.outPoint - cl.inPoint, end = (c + 1 < times.length) ? times[c + 1] : times[c] + dur;
            cl.startTime += times[c] - cl.inPoint;
            cl.outPoint = Math.min(cl.inPoint + dur, end);
        }
        return Math.min(clips.length, times.length) + " clips synced";
    }));
    EF.tabs.push(tab);
})();
