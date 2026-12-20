// =====================================================================
//  EditForge  -  all-in-one edit toolkit panel for After Effects 2026
//  Shakes · Transitions · Time warps · CC · Text · Watermarks · Overlays
//  SFX + beat sync · your .ffx preset library · tools
// =====================================================================
(function () {
    var root = File($.fileName).parent;
    var libs = ["core", "shakes", "overlays", "transitions", "time", "color", "text", "mark", "audio", "library", "tools", "creators", "twixtor", "wmtut", "templates"];
    for (var i = 0; i < libs.length; i++) $.evalFile(new File(root.fsName + "/lib/" + libs[i] + ".jsx"));
    EF.root = root;
})();

EF.buildUI = function (thisObj) {
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", "EditForge", undefined, { resizeable: true });
    win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.spacing = 6; win.margins = 8;
    EF.ui = {};
    var S = EF.state;
    S.pro = EF.pref("pro", true); S.frames = EF.pref("frames", 12); S.intensity = EF.pref("intensity", 1); S.target = EF.pref("target", "adj");

    var pen = function (el, rgb) { try { el.graphics.foregroundColor = el.graphics.newPen(el.graphics.PenType.SOLID_COLOR, rgb, 1); } catch (e) { } };
    var font = function (el, style, size) { try { el.graphics.font = ScriptUI.newFont("Segoe UI", style, size); } catch (e) { } };
    var ACCENT = [1, 0.32, 0.42, 1];

    // ---------------------------------------------------------- header
    var head = win.add("group"); head.alignChildren = ["left", "center"];
    var title = head.add("statictext", undefined, "EDITFORGE"); font(title, "BOLD", 16); pen(title, ACCENT);
    var ver = head.add("statictext", undefined, "v" + EF.VERSION); pen(ver, [0.6, 0.6, 0.6, 1]);
    var sp = head.add("group"); sp.alignment = ["fill", "center"];
    var pro = head.add("checkbox", undefined, "Pro plugins"); pro.value = S.pro; pro.alignment = ["right", "center"];
    pro.helpTip = "Use your installed plugins when they do it better:\nDeep Glow 2, Sapphire S_Shake, Twixtor Pro, RSMB, Universe.\nOff = stock After Effects only.";
    pro.onClick = function () { S.pro = pro.value; EF.setPref("pro", S.pro); };

    // ---------------------------------------------------------- global controls
    var gc = win.add("panel"); gc.orientation = "column"; gc.alignChildren = ["fill", "top"]; gc.margins = [8, 10, 8, 6]; gc.spacing = 4;
    var r1 = gc.add("group"); r1.alignChildren = ["left", "center"]; r1.spacing = 4;
    r1.add("statictext", undefined, "Length");
    var fr = r1.add("edittext", undefined, String(S.frames)); fr.characters = 3; fr.helpTip = "Effect / transition length in frames";
    r1.add("statictext", undefined, "fr");
    var quick = [6, 8, 12, 18, 24];
    for (var q = 0; q < quick.length; q++) (function (v) {
        var b = r1.add("button", undefined, String(v)); b.preferredSize = [30, 22];
        b.onClick = function () { fr.text = String(v); fr.onChange(); };
    })(quick[q]);
    fr.onChange = function () { var v = parseInt(fr.text, 10); if (!(v > 0)) v = 12; S.frames = v; fr.text = String(v); EF.setPref("frames", v); };
    var r2 = gc.add("group"); r2.alignChildren = ["left", "center"]; r2.spacing = 4;
    r2.add("statictext", undefined, "Strength");
    var sl = r2.add("slider", undefined, S.intensity * 100, 25, 300); sl.alignment = ["fill", "center"]; sl.preferredSize = [120, 18];
    var slv = r2.add("statictext", undefined, Math.round(S.intensity * 100) + "%"); slv.characters = 5;
    sl.onChanging = function () { slv.text = Math.round(sl.value) + "%"; };
    sl.onChange = function () { S.intensity = Math.round(sl.value) / 100; slv.text = Math.round(sl.value) + "%"; EF.setPref("intensity", S.intensity); };
    var r3 = gc.add("group"); r3.alignChildren = ["left", "center"]; r3.spacing = 4;
    r3.add("statictext", undefined, "Apply to");
    var tg = r3.add("dropdownlist", undefined, ["New adjustment layer", "Selected layers"]); tg.selection = S.target === "sel" ? 1 : 0; tg.alignment = ["fill", "center"];
    tg.helpTip = "Shakes / overlays / CC: create a new adjustment layer at the playhead, or put the effect straight on the selected layers.\n(Transitions always use an adjustment layer; reveal transitions use the selected clip.)";
    tg.onChange = function () { S.target = tg.selection.index === 1 ? "sel" : "adj"; EF.setPref("target", S.target); };

    // ---------------------------------------------------------- body: sidebar + stack
    var body = win.add("group"); body.orientation = "row"; body.alignChildren = ["fill", "fill"]; body.alignment = ["fill", "fill"];
    var SECTIONS = [["fav", "♥ Favorites"], ["creators", "★ Creator Packs"], ["shake", "Shakes"], ["trans", "Transitions"], ["time", "Time / Velocity"], ["twixtor", "Twixtor"], ["color", "Color (CC)"], ["text", "Text"], ["mark", "Watermark"], ["fx", "Overlays"], ["audio", "Audio & Beats"], ["lib", "My Presets"], ["tools", "Tools"], ["find", "⌕ Search all"]];
    var nav = body.add("listbox", undefined, []); nav.preferredSize = [118, 220]; nav.alignment = ["left", "fill"];
    for (var s = 0; s < SECTIONS.length; s++) nav.add("item", SECTIONS[s][1]);
    var stack = body.add("group"); stack.orientation = "stack"; stack.alignment = ["fill", "fill"]; stack.alignChildren = ["fill", "top"];
    var pages = {};
    var tabById = {}; for (var t = 0; t < EF.tabs.length; t++) tabById[EF.tabs[t].id] = EF.tabs[t];

    // Each section = scrollable page: a clipping viewport + a tall content group moved by a scrollbar.
    var page = function (id) {
        var outer = stack.add("group"); outer.orientation = "row"; outer.alignChildren = ["fill", "fill"]; outer.alignment = ["fill", "fill"]; outer.spacing = 2; outer.margins = 0; outer.visible = false;
        var view = outer.add("group"); view.orientation = "column"; view.alignChildren = ["fill", "top"]; view.alignment = ["fill", "fill"]; view.margins = 0;
        view.preferredSize = [270, 220]; // small preferred height so the panel can be short; it still fills the space it gets
        var content = view.add("group"); content.orientation = "column"; content.alignChildren = ["fill", "top"]; content.alignment = ["fill", "top"]; content.spacing = 4; content.margins = [0, 0, 4, 6];
        var sb = outer.add("scrollbar", undefined, 0, 0, 100); sb.alignment = ["right", "fill"]; sb.preferredSize = [16, -1];
        var P = { outer: outer, view: view, content: content, sb: sb };
        P.apply = function () { try { content.location = [content.location[0], -Math.round(sb.value)]; } catch (e) { } };
        P.update = function () {
            try {
                // the visible area is the outer row; pin the viewport to it (the layout would let it grow to the content)
                var ow = outer.size.width, vh = outer.size.height, vw = Math.max(60, ow - sb.size.width - 2);
                view.location = [0, 0]; view.size = [vw, vh];
                var ch = content.preferredSize.height;
                content.size = [vw, ch];
                content.layout.resize(); // re-flow the buttons to the visible width
                var max = Math.max(0, ch - vh);
                sb.maxvalue = Math.max(1, max); sb.enabled = max > 0;
                sb.stepdelta = 40; sb.jumpdelta = Math.max(40, Math.round(vh * 0.85));
                if (sb.value > max) sb.value = max;
                P.apply();
            } catch (e) { }
        };
        sb.onChanging = sb.onChange = P.apply;
        // mouse wheel over the page (where ScriptUI delivers wheel events)
        var wheel = function (ev) { try { var d = (ev.wheelDelta || -ev.detail || 0) > 0 ? -1 : 1; sb.value = EF.clamp(sb.value + d * 60, 0, sb.maxvalue); P.apply(); } catch (e) { } };
        try { outer.addEventListener("mousewheel", wheel); content.addEventListener("mousewheel", wheel); } catch (e) { }
        pages[id] = P;
        return content;
    };
    var refreshScroll = function () { for (var k in pages) if (pages[k].outer.visible) pages[k].update(); };
    var heading = function (p, txt) { var h = p.add("statictext", undefined, txt.toUpperCase()); font(h, "BOLD", 11); pen(h, ACCENT); return h; };
    // ---- favourites: Ctrl+click any tool button to pin/unpin it (stored in prefs, order = order added)
    var favBtns = {}; // id -> [buttons] so stars update everywhere
    EF.favList = function () { var f = EF.pref("favActions", []); var out = []; for (var i = 0; i < f.length; i++) if (EF.actions[f[i]]) out.push(f[i]); return out; };
    EF.isFav = function (id) { return EF.indexOf(EF.favList(), id) >= 0; };
    var btnLabel = function (id) { return (EF.isFav(id) ? "★ " : "") + EF.actions[id].label; };
    EF.toggleFav = function (id) {
        var f = EF.favList(), i = EF.indexOf(f, id);
        if (i >= 0) f.splice(i, 1); else f.push(id);
        EF.setPref("favActions", f);
        var bs = favBtns[id] || [];
        for (var k = 0; k < bs.length; k++) try { bs[k].text = btnLabel(id); } catch (e) { }
        EF.status((i >= 0 ? "☆ Removed from" : "★ Added to") + " Favorites: " + EF.actions[id].label);
        if (EF.ui.favFill) EF.ui.favFill();
    };
    var ctrlHeld = function () { try { var k = ScriptUI.environment.keyboardState; return k.ctrlKey || k.metaKey; } catch (e) { return false; } };
    var grid = function (p, ids, cols) {
        cols = cols || 2;
        for (var i = 0; i < ids.length; i += cols) {
            var row = p.add("group"); row.orientation = "row"; row.alignChildren = ["fill", "center"]; row.alignment = ["fill", "top"]; row.spacing = 3;
            for (var j = i; j < i + cols; j++) {
                if (j >= ids.length) { var pad = row.add("group"); pad.preferredSize = [80, 22]; pad.alignment = ["fill", "center"]; continue; }
                (function (id) {
                    var a = EF.actions[id], b = row.add("button", undefined, btnLabel(id));
                    b.helpTip = a.tip + "\n\nCtrl+click = add/remove ★ Favorites"; b.preferredSize = [80, 24]; b.alignment = ["fill", "center"];
                    b.onClick = function () { if (ctrlHeld()) EF.toggleFav(id); else EF.run(id); };
                    (favBtns[id] = favBtns[id] || []).push(b);
                })(ids[j]);
            }
        }
    };
    var fontList = function () {
        var f = EF.loadFonts(), out = [];
        for (var i = 0; i < f.length; i++) { var dup = false; for (var k = 0; k < out.length; k++) if (out[k].family === f[i].family) dup = true; if (!dup) out.push(f[i]); }
        return out;
    };
    var fontDrop = function (p, current, onPick) {
        var fl = fontList(), names = [];
        for (var i = 0; i < fl.length; i++) names.push(fl[i].family + "  · " + fl[i].cat);
        var dd = p.add("dropdownlist", undefined, names); dd.alignment = ["fill", "center"];
        var sel = 0; for (var j = 0; j < fl.length; j++) if (fl[j].family === current) sel = j;
        dd.selection = sel;
        dd.onChange = function () { if (dd.selection) onPick(fl[dd.selection.index].family); };
        return dd;
    };

    // --- simple action pages
    var simple = { shake: "Shakes", trans: "Transitions", time: "Time / Velocity", color: "Color looks", tools: "Tools" };
    for (var sid in simple) {
        var pg = page(sid), tb = tabById[sid];
        heading(pg, simple[sid]);
        if (sid === "trans") pg.add("statictext", undefined, "Playhead on the cut. Reveal wipes: select the incoming clip.", { multiline: true });
        if (sid === "time") pg.add("statictext", undefined, "Select clip(s); effect starts at the playhead.", { multiline: true });
        grid(pg, tb.items, 2);
    }

    // re-layout one page without letting the panel jump size
    var relayout = function (id) {
        var keep = win.size ? [win.size[0], win.size[1]] : null;
        win.layout.layout(true);
        if (keep && keep[0] > 0) { try { win.size = keep; win.layout.resize(); } catch (e) { } }
        pages[id].update();
    };

    // --- favourites page: pinned tools + starred .ffx presets
    (function () {
        var pg = page("fav"), P = EF.lib;
        var note = function (txt) { var s = pg.add("statictext", undefined, txt, { multiline: true }); s.preferredSize = [240, -1]; pen(s, [0.7, 0.7, 0.7, 1]); return s; };
        var fill = function () {
            while (pg.children.length) pg.remove(pg.children[0]);
            heading(pg, "♥ Favorites");
            var ids = EF.favList();
            if (!ids.length) note("No favourites yet.\nCtrl+click any button in any section to pin it here.");
            else { note("Ctrl+click a button to unpin it."); grid(pg, ids, 2); }
            heading(pg, "Favourite presets (.ffx)");
            var favs = P.favs(), idx = P.load(), list = [];
            for (var i = 0; i < idx.length; i++) if (favs[idx[i].p]) list.push(idx[i]);
            if (!list.length) note("Star presets in My Presets (★ button) and they show up here.");
            for (var r = 0; r < list.length; r += 2) {
                var row = pg.add("group"); row.orientation = "row"; row.alignChildren = ["fill", "center"]; row.alignment = ["fill", "top"]; row.spacing = 3;
                for (var j = r; j < r + 2; j++) {
                    if (j >= list.length) { var pad = row.add("group"); pad.preferredSize = [80, 22]; pad.alignment = ["fill", "center"]; continue; }
                    (function (e) {
                        var b = row.add("button", undefined, "★ " + e.n); b.preferredSize = [80, 24]; b.alignment = ["fill", "center"];
                        b.helpTip = e.c + " · " + e.k + "\nClick = apply.  Ctrl+click = unstar.";
                        b.onClick = function () { if (ctrlHeld()) { P.toggleFav(e.p); fill(); if (EF.ui.libFill) EF.ui.libFill(); } else P.apply(e); };
                    })(list[j]);
                }
            }
            relayout("fav");
        };
        pg.onShow = fill;
        EF.ui.favFill = function () { if (pages.fav.outer.visible) fill(); };
    })();

    // --- twixtor page (credited smooth slow-mo recipes)
    (function () {
        var pg = page("twixtor"), tb = tabById.twixtor;
        heading(pg, "Twixtor");
        var nt = pg.add("statictext", undefined, "Select clip(s), click a recipe. Uses your Twixtor Pro / Twixtor; Timewarp if neither is installed.", { multiline: true }); nt.preferredSize = [240, -1];
        for (var g = 0; g < tb.groups.length; g++) {
            var gr = tb.groups[g], h = pg.add("statictext", undefined, "▸ " + gr.who + (gr.src ? "   – " + gr.src : ""));
            font(h, "BOLD", 10); pen(h, [0.85, 0.85, 0.85, 1]);
            grid(pg, gr.items, 2);
        }
    })();

    // --- creator packs page (credited recipes from YouTube tutorials)
    (function () {
        var pg = page("creators"), tb = tabById.creators;
        heading(pg, "Creator Packs");
        pg.add("statictext", undefined, "Recipes rebuilt from creators' tutorials. Pro = their exact plugins.", { multiline: true });
        for (var g = 0; g < tb.groups.length; g++) {
            var gr = tb.groups[g], h = pg.add("statictext", undefined, "▸ " + gr.who + "   – " + gr.src);
            font(h, "BOLD", 10); pen(h, [0.85, 0.85, 0.85, 1]);
            grid(pg, gr.items, 2);
        }
    })();

    // --- text page
    (function () {
        var pg = page("text"), X = EF.text, o = X.opts;
        var saved = EF.pref("textOpts", null); if (saved) for (var k in saved) o[k] = saved[k];
        var save = function () { EF.setPref("textOpts", o); };
        heading(pg, "Text");
        var tx = pg.add("edittext", undefined, o.text, { multiline: true }); tx.preferredSize = [200, 46];
        tx.helpTip = "Your text. For captions/lyrics: one line per caption (or separate with | ).";
        tx.onChange = function () { o.text = tx.text; save(); };
        var fr1 = pg.add("group"); fr1.add("statictext", undefined, "Font");
        fontDrop(fr1, o.font, function (f) { o.font = f; save(); });
        var fr2 = pg.add("group"); fr2.add("statictext", undefined, "Size");
        var sz = fr2.add("edittext", undefined, String(o.size)); sz.characters = 4;
        sz.onChange = function () { o.size = parseInt(sz.text, 10) || 140; save(); };
        var cols = []; for (var c = 0; c < X.COLORS.length; c++) cols.push(X.COLORS[c][0]);
        var cd = fr2.add("dropdownlist", undefined, cols); cd.selection = 0; cd.alignment = ["fill", "center"];
        for (var c2 = 0; c2 < X.COLORS.length; c2++) if (EF.json.stringify(EF.hex(X.COLORS[c2][1])) === EF.json.stringify(o.color)) cd.selection = c2;
        cd.onChange = function () { o.color = EF.hex(X.COLORS[cd.selection.index][1]); save(); };
        var fr3 = pg.add("group");
        var cb = function (label, key) { var x = fr3.add("checkbox", undefined, label); x.value = !!o[key]; x.onClick = function () { o[key] = x.value; save(); }; };
        cb("CAPS", "caps"); cb("Stroke", "stroke"); cb("Glow", "glow"); cb("Shadow", "shadow");
        grid(pg, tabById.text.items.slice(0, tabById.text.items.length - 1), 2);
        heading(pg, "Captions / lyrics");
        var cr = pg.add("group"); cr.add("statictext", undefined, "Animate with");
        var anims = [], animIds = tabById.text.items.slice(0, tabById.text.items.length - 1);
        for (var a = 0; a < animIds.length; a++) anims.push(EF.actions[animIds[a]].label);
        var ad = cr.add("dropdownlist", undefined, anims); ad.selection = 0; ad.alignment = ["fill", "center"];
        ad.onChange = function () { X.captionAnim = animIds[ad.selection.index]; };
        grid(pg, ["tx_captions"], 1);
    })();

    // --- watermark page
    (function () {
        var pg = page("mark"), M = EF.mark, o = M.opts;
        var saved = EF.pref("markOpts", null); if (saved) for (var k in saved) o[k] = saved[k];
        var save = function () { EF.setPref("markOpts", o); };
        heading(pg, "Watermark");
        var g1 = pg.add("group"); g1.add("statictext", undefined, "User  @");
        var u = g1.add("edittext", undefined, o.user); u.alignment = ["fill", "center"]; u.onChange = function () { o.user = u.text; save(); };
        var gt = pg.add("group"); gt.add("statictext", undefined, "Tag");
        var tg2 = gt.add("edittext", undefined, o.tag || ""); tg2.alignment = ["fill", "center"]; tg2.helpTip = "Short tag for templates (e.g. RXTR). Empty = first letters of your user name.";
        tg2.onChange = function () { o.tag = tg2.text; save(); };
        var g2 = pg.add("group"); g2.add("statictext", undefined, "Song");
        var sg = g2.add("edittext", undefined, o.song); sg.alignment = ["fill", "center"]; sg.onChange = function () { o.song = sg.text; save(); };
        var g3 = pg.add("group"); g3.add("statictext", undefined, "Font");
        fontDrop(g3, o.font, function (f) { o.font = f; save(); });
        var g4 = pg.add("group"); g4.add("statictext", undefined, "Where");
        var pd = g4.add("dropdownlist", undefined, M.POS); pd.selection = Math.max(0, EF.indexOf(M.POS, o.pos)); pd.alignment = ["fill", "center"];
        pd.onChange = function () { o.pos = M.POS[pd.selection.index]; save(); };
        var g5 = pg.add("group"); g5.add("statictext", undefined, "Opacity");
        var op = g5.add("slider", undefined, o.opacity, 5, 100); op.alignment = ["fill", "center"];
        op.onChange = function () { o.opacity = Math.round(op.value); save(); };
        grid(pg, tabById.mark.items.slice(0, 9), 2);
        heading(pg, "Decorations");
        var tplIds = tabById.mark.templates || [], tutIds = tabById.mark.tutorials || [], decor = [];
        for (var di = 9; di < tabById.mark.items.length; di++) { var did = tabById.mark.items[di]; if (EF.indexOf(tplIds, did) < 0 && EF.indexOf(tutIds, did) < 0) decor.push(did); }
        grid(pg, decor, 2);
        if (tutIds.length) {
            heading(pg, "Logo reveals (from tutorials)");
            var tn = pg.add("statictext", undefined, "Select a logo layer, or nothing to use your User @ name.", { multiline: true }); tn.preferredSize = [240, -1];
            grid(pg, tutIds, 1);
        }
        heading(pg, "Templates (creator projects)");
        if (!tplIds.length) { var nt = pg.add("statictext", undefined, "Drop .aep watermark templates into assets › Watermark Templates.", { multiline: true }); nt.preferredSize = [240, -1]; }
        for (var ti = 0; ti < tplIds.length; ti++) (function (id) {
            var a = EF.actions[id], row = pg.add("group"); row.orientation = "row"; row.alignChildren = ["fill", "center"]; row.alignment = ["fill", "top"]; row.spacing = 3;
            var b = row.add("button", undefined, btnLabel(id)); b.helpTip = a.tip + "\n\nCtrl+click = add/remove ★ Favorites"; b.alignment = ["fill", "center"]; b.preferredSize = [120, 24];
            b.onClick = function () { if (ctrlHeld()) EF.toggleFav(id); else EF.run(id); };
            (favBtns[id] = favBtns[id] || []).push(b);
            var pv = row.add("button", undefined, "▶"); pv.preferredSize = [30, 24]; pv.alignment = ["right", "center"]; pv.helpTip = "Preview this template";
            pv.onClick = function () { var f = a.template && a.template.preview; if (f && f.exists) f.execute(); else alert("No preview video for this template."); };
            var cfg = a.template;
            if (cfg && cfg.font && (cfg.fontUrl || cfg.fontLink) && !EF.tpl.fontOK(cfg.font)) {
                var gf = row.add("button", undefined, "Aa"); gf.preferredSize = [32, 24]; gf.alignment = ["right", "center"];
                gf.helpTip = cfg.font + " isn't installed (using " + (cfg.fallbackFont || "Poppins-Black") + " for now).\nClick to open its free download page, install it, then restart After Effects.";
                gf.onClick = function () { EF.tpl.getFont(cfg); };
            }
        })(tplIds[ti]);
    })();

    // --- overlays page
    (function () {
        var pg = page("fx"), O = EF.overlay;
        heading(pg, "Overlays & looks");
        grid(pg, tabById.fx.items, 2);
        heading(pg, "My overlay files");
        var g = pg.add("group");
        var pick = g.add("button", undefined, "Choose folder…");
        var bl = g.add("dropdownlist", undefined, ["Screen", "Add", "Overlay", "Normal"]); bl.selection = 0;
        var lb = pg.add("listbox", undefined, []); lb.preferredSize = [200, 110];
        var fill = function () {
            lb.removeAll(); var fs = O.files();
            for (var i = 0; i < fs.length; i++) { var it = lb.add("item", decodeURI(fs[i].name)); it.file = fs[i]; }
            if (!fs.length) lb.add("item", O.folder() ? "(no video/image files found)" : "(choose a folder of overlays)");
        };
        pick.onClick = function () { var f = Folder.selectDialog("Folder with your overlay videos / PNGs"); if (f) { EF.setPref("overlayFolder", f.fsName); fill(); } };
        var add = function () {
            if (!lb.selection || !lb.selection.file) return;
            var modes = [BlendingMode.SCREEN, BlendingMode.ADD, BlendingMode.OVERLAY, BlendingMode.NORMAL];
            O.addOverlayFile(lb.selection.file, modes[bl.selection.index]);
        };
        lb.onDoubleClick = add;
        var b = pg.add("button", undefined, "Add at playhead"); b.onClick = add;
        fill();
    })();

    // --- audio page
    (function () {
        var pg = page("audio"), A = EF.audio;
        heading(pg, "Sound effects");
        var g = pg.add("group");
        var srch = g.add("edittext", undefined, ""); srch.alignment = ["fill", "center"]; srch.helpTip = "Search sounds";
        var cat = g.add("dropdownlist", undefined, ["All"]); cat.selection = 0;
        var lb = pg.add("listbox", undefined, []); lb.preferredSize = [200, 150];
        var all = [];
        var reload = function () {
            all = A.list(); var cats = ["All"];
            for (var i = 0; i < all.length; i++) if (EF.indexOf(cats, all[i].cat) < 0) cats.push(all[i].cat);
            cat.removeAll(); for (var c = 0; c < cats.length; c++) cat.add("item", cats[c]); cat.selection = 0;
        };
        var fill = function () {
            lb.removeAll(); var q = srch.text.toLowerCase(), cs = cat.selection ? cat.selection.text : "All";
            for (var i = 0; i < all.length; i++) {
                var e = all[i]; if (cs !== "All" && e.cat !== cs) continue; if (q && e.name.toLowerCase().indexOf(q) < 0) continue;
                var it = lb.add("item", e.name + "   · " + e.cat); it.file = e.file;
            }
        };
        reload(); fill();
        srch.onChanging = fill; cat.onChange = fill;
        var bg = pg.add("group");
        var pv = bg.add("button", undefined, "▶ Preview"); pv.onClick = function () { if (lb.selection) A.preview(lb.selection.file); };
        var ad = bg.add("button", undefined, "Add at playhead"); ad.onClick = function () { if (lb.selection) A.add(lb.selection.file); };
        lb.onDoubleClick = function () { if (lb.selection) A.add(lb.selection.file); };
        var my = bg.add("button", undefined, "+ My folder"); my.helpTip = "Add your own SFX folder";
        my.onClick = function () { var f = Folder.selectDialog("Your SFX folder"); if (f) { EF.setPref("sfxFolder", f.fsName); reload(); fill(); } };

        heading(pg, "Beat sync");
        var bs = pg.add("group"); bs.add("statictext", undefined, "Sensitivity");
        var sens = bs.add("slider", undefined, 1.6, 0.5, 3.5); sens.alignment = ["fill", "center"]; sens.helpTip = "Lower = more beats";
        sens.onChange = function () { A.sens = sens.value; };
        bs.add("statictext", undefined, "Min gap");
        var gap = bs.add("edittext", undefined, "6"); gap.characters = 3; gap.onChange = function () { A.gap = parseInt(gap.text, 10) || 6; };
        grid(pg, ["au_detect", "au_marker", "au_clear", "au_cut", "au_sync"], 2);
        var ag = pg.add("group"); ag.add("statictext", undefined, "On markers:");
        var ids = [], labels = [], src = ["creators", "shake", "trans", "fx"];
        for (var s = 0; s < src.length; s++) { var items = tabById[src[s]].items; for (var k = 0; k < items.length; k++) { var ac = EF.actions[items[k]]; if (/^tr_(circle|diamond|star|window|linear|clock|blinds)$|^cr_(rd_fade|rd_ghost|rd_pan|rd_flicker|rd_zoom|jay_depth|md_words|bart_float)$/.test(ac.id)) continue; ids.push(ac.id); labels.push(tabById[src[s]].label + " › " + ac.label); } }
        var dd = ag.add("dropdownlist", undefined, labels); dd.alignment = ["fill", "center"]; dd.selection = Math.max(0, EF.indexOf(ids, "shake_impact"));
        dd.onChange = function () { A.applyId = ids[dd.selection.index]; };
        grid(pg, ["au_apply"], 1);
    })();

    // --- preset library page
    (function () {
        var pg = page("lib"), P = EF.lib;
        heading(pg, "My preset packs (.ffx)");
        var g = pg.add("group");
        var srch = g.add("edittext", undefined, ""); srch.alignment = ["fill", "center"]; srch.helpTip = "Search name / pack / category";
        var cats = ["All", "★ Favorites"]; for (var c = 0; c < P.CATS.length; c++) cats.push(P.CATS[c][0]); cats.push("Other Effects");
        var cat = g.add("dropdownlist", undefined, cats); cat.selection = 0;
        var lb = pg.add("listbox", undefined, [], { numberOfColumns: 2, showHeaders: true, columnTitles: ["Preset", "Pack"], columnWidths: [190, 130] });
        lb.preferredSize = [300, 300];
        var count = pg.add("statictext", undefined, ""); count.characters = 30;
        var fill = function () {
            lb.removeAll();
            var cs = cat.selection.text, fav = cs.indexOf("Favorites") >= 0, favs = P.favs();
            var list = P.filter(srch.text, fav ? "All" : cs, fav);
            for (var i = 0; i < list.length && i < 800; i++) {
                var it = lb.add("item", (favs[list[i].p] ? "★ " : "") + list[i].n); it.subItems[0].text = list[i].k; it.entry = list[i];
            }
            count.text = list.length + " presets  (double-click = apply)";
        };
        srch.onChanging = fill; cat.onChange = fill;
        lb.onDoubleClick = function () { if (lb.selection) P.apply(lb.selection.entry); };
        var bg = pg.add("group");
        var ap = bg.add("button", undefined, "Apply"); ap.onClick = lb.onDoubleClick;
        var fv = bg.add("button", undefined, "★"); fv.preferredSize = [30, 24]; fv.helpTip = "Toggle favourite";
        fv.onClick = function () { if (lb.selection) { P.toggleFav(lb.selection.entry.p); fill(); } };
        var rs = bg.add("button", undefined, "Rescan"); rs.onClick = function () { P.scan(); fill(); };
        var fo = bg.add("button", undefined, "Folders…");
        fo.helpTip = "Folders scanned for .ffx presets";
        fo.onClick = function () {
            var cur = P.roots().join(";\n");
            var v = prompt("Folders to scan for .ffx presets (separate with ;)", cur.replace(/\n/g, ""));
            if (v !== null) { var arr = v.split(";"), out = []; for (var i = 0; i < arr.length; i++) if (EF.trim(arr[i])) out.push(EF.trim(arr[i])); EF.setPref("presetRoots", out); P.scan(); fill(); }
        };
        var rv = bg.add("button", undefined, "Show"); rv.helpTip = "Show the preset file in Explorer";
        rv.onClick = function () { if (lb.selection) new File(lb.selection.entry.p).parent.execute(); };
        pg.onShow = fill;
        EF.ui.libFill = fill;
    })();

    // --- search all
    (function () {
        var pg = page("find");
        heading(pg, "Search every effect");
        var q = pg.add("edittext", undefined, ""); q.alignment = ["fill", "top"];
        var lb = pg.add("listbox", undefined, []); lb.preferredSize = [240, 320];
        var all = [];
        for (var t = 0; t < EF.tabs.length; t++) for (var i = 0; i < EF.tabs[t].items.length; i++) { var a = EF.actions[EF.tabs[t].items[i]]; all.push({ id: a.id, s: EF.tabs[t].label + " › " + a.label, tip: a.tip }); }
        var fill = function () {
            lb.removeAll(); var s = q.text.toLowerCase();
            for (var i = 0; i < all.length; i++) if (!s || (all[i].s + " " + all[i].tip).toLowerCase().indexOf(s) >= 0) { var it = lb.add("item", (EF.isFav(all[i].id) ? "★ " : "") + all[i].s); it.id = all[i].id; }
        };
        q.onChanging = fill; fill();
        lb.onDoubleClick = function () { if (lb.selection) EF.run(lb.selection.id); };
        var fr = pg.add("group"); fr.alignChildren = ["left", "center"];
        var fb = fr.add("button", undefined, "★ Favorite"); fb.helpTip = "Add/remove the selected tool in ♥ Favorites";
        fb.onClick = function () { if (!lb.selection) return; var keep = lb.selection.index; EF.toggleFav(lb.selection.id); fill(); try { lb.selection = keep; } catch (e) { } };
        fr.add("statictext", undefined, "Double-click to run.");
        pg.onShow = fill;
    })();

    // ---------------------------------------------------------- status + footer
    var foot = win.add("group"); foot.alignment = ["fill", "bottom"];
    EF.ui.status = foot.add("statictext", undefined, "Ready. Hover any button for a tip.", { truncate: "end" }); EF.ui.status.alignment = ["fill", "center"];
    pen(EF.ui.status, [0.7, 0.7, 0.7, 1]);
    var fontsBtn = foot.add("button", undefined, "Fonts"); fontsBtn.preferredSize = [48, 22];
    fontsBtn.helpTip = "Install the bundled fonts for your Windows user (restart AE afterwards)";
    fontsBtn.onClick = function () {
        var ps = new File(EF.root.fsName + "/tools/install-fonts.ps1");
        var r = system.callSystem('powershell -NoProfile -ExecutionPolicy Bypass -File "' + ps.fsName + '"');
        alert(r || "Done. Restart After Effects to see new fonts.");
    };

    nav.onChange = function () {
        if (!nav.selection) return;
        var id = SECTIONS[nav.selection.index][0];
        for (var k in pages) pages[k].outer.visible = (k === id);
        if (pages[id].content.onShow) pages[id].content.onShow();
        EF.setPref("section", nav.selection.index);
        pages[id].sb.value = 0;
        var keep = win.size ? [win.size[0], win.size[1]] : null;
        win.layout.layout(true);
        if (keep && keep[0] > 0) { try { win.size = keep; win.layout.resize(); } catch (e) { } } // don't let the panel jump to its full preferred size
        pages[id].update();
    };
    nav.selection = EF.pref("section", 0);

    win.onResizing = win.onResize = function () { this.layout.resize(); refreshScroll(); };
    if (win instanceof Window) { win.center(); win.show(); } else { win.layout.layout(true); win.layout.resize(); }
    refreshScroll();
    return win;
};
