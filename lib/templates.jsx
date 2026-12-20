// EditForge: watermark TEMPLATES - real .aep watermark/end-card projects from creators.
// Each template lives in assets/Watermark Templates/<Name>/ with:
//   template.aep   the creator's project
//   template.json  which comps/text layers to fill (see README)
//   preview.mp4    optional preview (the ▶ button)
// One click: imports a fresh copy, puts your tag + @username in, swaps a missing font, drops it at the playhead.
(function () {
    var T = EF.tpl = {};
    var ROOT = File($.fileName).parent.parent; // EditForge folder (EF.root isn't set yet while modules load)
    T.dir = function () { return new Folder(ROOT.fsName + "/assets/Watermark Templates"); };
    T.slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "_"); };
    T.list = function () {
        var d = T.dir(), out = [];
        if (!d.exists) return out;
        var fs = d.getFiles();
        for (var i = 0; i < fs.length; i++) {
            if (!(fs[i] instanceof Folder)) continue;
            var j = new File(fs[i].fsName + "/template.json"), a = new File(fs[i].fsName + "/template.aep");
            if (!j.exists || !a.exists) continue;
            var cfg; try { cfg = EF.json.parse(EF.readText(j.fsName)); } catch (e) { continue; }
            cfg.dir = fs[i]; cfg.aep = a; cfg.preview = new File(fs[i].fsName + "/preview.mp4");
            cfg.id = "tpl_" + T.slug(decodeURI(fs[i].name));
            cfg.who = String(cfg.credit || "").split(" (")[0];
            out.push(cfg);
        }
        out.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
        return out;
    };
    T.fontOK = function (ps) {
        try { var f = app.fonts.getFontsByPostScriptName(ps); return !!(f && f.length && !f[0].isSubstitute); }
        catch (e) { return true; } // older AE: can't check, assume installed
    };
    // open the template's font download page (shortcut file in its folder, else the URL)
    T.getFont = function (cfg) {
        var f = cfg.fontLink ? new File(cfg.dir.fsName + "/" + cfg.fontLink) : null;
        if (f && f.exists) { f.execute(); return; }
        if (cfg.fontUrl) {
            var u = new File(Folder.temp.fsName + "/editforge_font_link.url");
            if (EF.writeText(u.fsName, "[InternetShortcut]\r\nURL=" + cfg.fontUrl + "\r\n")) u.execute();
            else alert("Get " + cfg.font + " here:\n" + cfg.fontUrl);
        }
    };
    T.find = function (folder, name) {
        for (var i = 1; i <= folder.numItems; i++) {
            var it = folder.item(i);
            if (it instanceof CompItem && it.name === name) return it;
            if (it instanceof FolderItem) { var r = T.find(it, name); if (r) return r; }
        }
        return null;
    };
    T.setText = function (comp, names, txt) {
        for (var i = 0; i < (names || []).length; i++) {
            var L = null; try { L = comp.layer(names[i]); } catch (e) { }
            if (!L) { EF.warn("template text layer missing: " + names[i]); continue; }
            var p = L.property("ADBE Text Properties").property("ADBE Text Document"), td = p.value;
            td.text = txt; p.setValue(td);
        }
    };
    T.disableFx = function (folder, matches) {
        for (var i = 1; i <= folder.numItems; i++) {
            var it = folder.item(i);
            if (it instanceof FolderItem) { T.disableFx(it, matches); continue; }
            if (!(it instanceof CompItem)) continue;
            for (var l = 1; l <= it.numLayers; l++) {
                var fx = it.layer(l).property("ADBE Effect Parade"); if (!fx) continue;
                for (var e = 1; e <= fx.numProperties; e++) if (EF.indexOf(matches, fx.property(e).matchName) >= 0) { try { fx.property(e).enabled = false; } catch (er) { } }
            }
        }
    };
    T.swapFonts = function (comp, font) {
        for (var i = 1; i <= comp.numLayers; i++) {
            var L = comp.layer(i); if (!(L instanceof TextLayer)) continue;
            var p = L.property("ADBE Text Properties").property("ADBE Text Document"), td = p.value;
            try { td.font = font; p.setValue(td); } catch (e) { }
        }
    };
    T.apply = function (cfg, ctx) {
        var M = EF.mark.opts;
        var user = EF.trim(String(M.user || "username")).replace(/^@/, "");
        var tag = EF.trim(String(M.tag || "")) || user.replace(/[^A-Za-z0-9]/g, "").substr(0, 5);
        if (cfg.caps) { user = user.toUpperCase(); tag = tag.toUpperCase(); }
        var io = new ImportOptions(cfg.aep); io.importAs = ImportAsType.PROJECT;
        var folder = app.project.importFile(io);
        folder.name = "WM " + cfg.name + " @" + user;
        folder.parentFolder = EF.projectFolder("EditForge Templates");
        var main = T.find(folder, cfg.mainComp), tc = T.find(folder, cfg.textComp) || main;
        if (!main) throw new Error("Template is missing its comp '" + cfg.mainComp + "'.");
        T.setText(tc, cfg.tagLayers, tag);
        // userFormat: "{USER}" = your name in caps, "{user}" = as typed, "{YEAR}" = this year (default "@{USER}")
        var raw = EF.trim(String(M.user || "username")).replace(/^@/, "");
        var fmt = String(cfg.userFormat || "@{USER}").replace(/\{USER\}/g, user).replace(/\{user\}/g, raw).replace(/\{YEAR\}/g, String(new Date().getFullYear()));
        T.setText(tc, cfg.userLayers, fmt);
        // per-layer blend modes, e.g. {"Black Solid 1": "ADD"} so a plugin's black base never covers footage
        if (cfg.blendModes) for (var bl in cfg.blendModes) if (cfg.blendModes.hasOwnProperty(bl)) {
            try { tc.layer(bl).blendingMode = BlendingMode[cfg.blendModes[bl]]; } catch (eb) { EF.warn("blend mode not set on " + bl); }
        }
        // switch off effects the template should not use (e.g. an unlicensed plugin that draws a warning)
        if (cfg.disableEffects && cfg.disableEffects.length) T.disableFx(folder, cfg.disableEffects);
        var note = "";
        // original font missing? use an installed alternate version first (fontAlts), then the bundled fallback
        var alt = null;
        if (cfg.font && !T.fontOK(cfg.font)) for (var a = 0; a < (cfg.fontAlts || []).length; a++) if (T.fontOK(cfg.fontAlts[a])) { alt = cfg.fontAlts[a]; break; }
        if (alt) { T.swapFonts(tc, alt); note = "using " + alt; }
        else if (cfg.font && !T.fontOK(cfg.font)) {
            T.swapFonts(tc, cfg.fallbackFont || "Poppins-Black");
            note = cfg.font + " not installed – using " + (cfg.fallbackFont || "Poppins-Black") + (cfg.fontUrl ? " (click Aa to get it free)" : "");
        }
        for (var n = 0; n < (cfg.needs || []).length; n++) if (!EF.hasFx(cfg.needs[n])) note += (note ? "; " : "") + cfg.needs[n] + " missing (that part won't render)";
        main.name = "WM " + cfg.name + " @" + user;
        var L = ctx.comp.layers.add(main);
        L.startTime = ctx.t; L.inPoint = ctx.t; L.outPoint = Math.min(ctx.comp.duration, ctx.t + (cfg.length || main.duration));
        var sz = cfg.size || [main.width, main.height];
        // "cover": fill the whole frame (for full-screen flashes); default fits inside the frame
        var s = (cfg.cover ? Math.max(ctx.W / sz[0], ctx.H / sz[1]) : Math.min(ctx.W / sz[0], ctx.H / sz[1])) * 100 * (cfg.fill || 1);
        EF.tr(L, "ADBE Scale").setValue([s, s]);
        EF.tr(L, "ADBE Position").setValue([ctx.cx, ctx.cy]);
        if (cfg.placeBlend) { try { L.blendingMode = BlendingMode[cfg.placeBlend]; } catch (ep) { } } // e.g. "ADD" for glow-on-black templates
        L.moveToBeginning(); L.label = 11;
        EF.tag(L, "Template:" + cfg.name);
        return "\"" + tag + "\" + @" + user + (note ? " – " + note : "") + " – by " + cfg.who;
    };

    // register every template as an action (so Search all + Favorites work) and attach to the Watermark tab
    var tab = null; for (var t = 0; t < EF.tabs.length; t++) if (EF.tabs[t].id === "mark") tab = EF.tabs[t];
    var list = T.list(), ids = [];
    for (var i = 0; i < list.length; i++) (function (cfg) {
        EF.reg(cfg.id, cfg.name + " · " + cfg.who,
            (cfg.about || "Watermark template") + "\nTemplate by " + cfg.credit + ". Uses your User @ and Tag; starts at the playhead." + (cfg.font ? "\nFont: " + cfg.font + " (falls back to " + (cfg.fallbackFont || "Poppins-Black") + " if not installed)." : ""),
            function (ctx) { return T.apply(cfg, ctx); }, { creator: cfg.who, template: cfg });
        ids.push(cfg.id);
    })(list[i]);
    if (tab) { tab.templates = ids; for (var k = 0; k < ids.length; k++) tab.items.push(ids[k]); }
})();
