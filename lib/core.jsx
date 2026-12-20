// EditForge core: shared helpers for every module (ExtendScript / ES3).
$.global.EF = {};
var EF = $.global.EF;

EF.VERSION = "1.0.0";
EF.TAG = "EditForge";
EF.actions = {};
EF.tabs = [];          // [{id, label, items:[actionId...], build:function(panel){}}]
EF.state = { intensity: 1, frames: 12, target: "adj", pro: true };
EF.log = [];

// ---------------------------------------------------------------- small utils
EF.trim = function (s) { return String(s).replace(/^\s+|\s+$/g, ""); };
EF.indexOf = function (arr, v) { for (var i = 0; i < arr.length; i++) if (arr[i] === v) return i; return -1; };
EF.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
EF.round = function (v, d) { var m = Math.pow(10, d || 0); return Math.round(v * m) / m; };
EF.hex = function (h) { // "#ff0044" -> [r,g,b,1]
    h = String(h).replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255, 1];
};
EF.warn = function (m) { EF.log.push(m); };

// Minimal JSON (ExtendScript has none built in)
EF.json = {
    stringify: function (v) {
        var t = typeof v;
        if (v === null || v === undefined) return "null";
        if (t === "number") return isFinite(v) ? String(v) : "null";
        if (t === "boolean") return String(v);
        if (t === "string") return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t") + '"';
        if (v instanceof Array) { var a = []; for (var i = 0; i < v.length; i++) a.push(EF.json.stringify(v[i])); return "[" + a.join(",") + "]"; }
        var o = []; for (var k in v) if (v.hasOwnProperty(k) && typeof v[k] !== "function") o.push(EF.json.stringify(k) + ":" + EF.json.stringify(v[k]));
        return "{" + o.join(",") + "}";
    },
    parse: function (s) { return eval("(" + s + ")"); }
};

// ---------------------------------------------------------------- files / settings
EF.dataFolder = function () {
    var f = new Folder(Folder.userData.fsName + "/EditForge");
    if (!f.exists) f.create();
    return f;
};
EF.readText = function (path) {
    var f = new File(path); if (!f.exists) return null;
    f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close(); return s;
};
EF.writeText = function (path, s) {
    try {
        var f = new File(path); f.encoding = "UTF-8";
        if (!f.open("w")) throw new Error("no write access");
        f.write(s); f.close();
        return true;
    } catch (e) {
        if (!EF._warnedWrite) {
            EF._warnedWrite = true;
            alert("EditForge can't save settings yet.\n\nIn After Effects open:\nEdit › Preferences › Scripting & Expressions\nand tick “Allow Scripts to Write Files and Access Network”.\n\nEverything else still works.");
        }
        return false;
    }
};
EF.prefs = null;
EF.loadPrefs = function () {
    if (EF.prefs) return EF.prefs;
    var s = EF.readText(EF.dataFolder().fsName + "/prefs.json");
    try { EF.prefs = s ? EF.json.parse(s) : {}; } catch (e) { EF.prefs = {}; }
    return EF.prefs;
};
EF.pref = function (k, def) { var p = EF.loadPrefs(); return (p[k] === undefined) ? def : p[k]; };
EF.setPref = function (k, v) { var p = EF.loadPrefs(); p[k] = v; EF.writeText(EF.dataFolder().fsName + "/prefs.json", EF.json.stringify(p)); };

// ---------------------------------------------------------------- effect availability
// (app.effects is very slow to read, so we ask a layer whether it can take the effect instead)
EF._fxCache = {};
EF.hasFx = function (match) {
    if (EF._fxCache[match] !== undefined) return EF._fxCache[match];
    var ok = false, tmp = null;
    try {
        var c = app.project.activeItem, L = null;
        if (c && c instanceof CompItem) for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).property("ADBE Effect Parade")) { L = c.layer(i); break; }
        if (!L) { tmp = app.project.items.addComp("__ef_probe", 4, 4, 1, 1, 1); L = tmp.layers.addSolid([0, 0, 0], "p", 4, 4, 1); }
        ok = L.property("ADBE Effect Parade").canAddProperty(match);
    } catch (e) { ok = false; }
    if (tmp) { var src = tmp.layer(1).source; tmp.remove(); try { src.remove(); } catch (e2) { } }
    EF._fxCache[match] = ok;
    return ok;
};
EF.usePro = function (match) { return EF.state.pro && EF.hasFx(match); };

// ---------------------------------------------------------------- comp + context
EF.comp = function () {
    var c = app.project.activeItem;
    if (!(c && c instanceof CompItem)) throw new Error("Open a composition first (click in its timeline).");
    return c;
};
EF.ctx = function (over) {
    var c = EF.comp();
    var sel = []; for (var i = 0; i < c.selectedLayers.length; i++) sel.push(c.selectedLayers[i]);
    var x = {
        comp: c, t: c.time, fd: c.frameDuration, fps: c.frameRate, W: c.width, H: c.height,
        cx: c.width / 2, cy: c.height / 2, I: EF.state.intensity, n: EF.state.frames,
        dur: EF.state.frames * c.frameDuration, sel: sel, target: EF.state.target
    };
    if (over) for (var k in over) x[k] = over[k];
    return x;
};

// Register an action. fn(ctx) does the work.
EF.reg = function (id, label, tip, fn, extra) {
    var a = { id: id, label: label, tip: tip || "", fn: fn };
    if (extra) for (var k in extra) a[k] = extra[k];
    EF.actions[id] = a;
    return id;
};

EF.status = function (m) { try { if (EF.ui && EF.ui.status) EF.ui.status.text = m; } catch (e) { } };

// Run an action inside one undo step, with friendly errors.
EF.run = function (id, over) {
    var a = EF.actions[id];
    if (!a) return;
    app.beginUndoGroup("EditForge: " + a.label);
    var ok = true;
    EF.notice = "";
    try {
        var res = a.fn(EF.ctx(over));
        EF.status("✔ " + a.label + (typeof res === "string" ? " – " + res : "") + (EF.notice ? " – " + EF.notice : ""));
    } catch (e) {
        ok = false;
        EF.status("✖ " + a.label + ": " + e.message);
        if (!EF.silent) alert("EditForge – " + a.label + "\n\n" + e.message + (e.line ? "\n(line " + e.line + ")" : ""));
    } finally { app.endUndoGroup(); }
    return ok;
};

// ---------------------------------------------------------------- project items / layers
EF.projectFolder = function (name) {
    var p = app.project;
    for (var i = 1; i <= p.numItems; i++) {
        var it = p.item(i);
        if (it instanceof FolderItem && it.name === name) return it;
    }
    return p.items.addFolder(name);
};
EF.tag = function (layer, what) { try { layer.comment = EF.TAG + ":" + what; } catch (e) { } return layer; };
EF.topSelected = function (ctx) {
    var top = null;
    for (var i = 0; i < ctx.sel.length; i++) if (!top || ctx.sel[i].index < top.index) top = ctx.sel[i];
    return top;
};
EF.place = function (ctx, layer) { // put new layer just above the top-most selected layer
    var top = EF.topSelected(ctx);
    try { if (top && top !== layer) layer.moveBefore(top); } catch (e) { }
};
EF.span = function (layer, start, dur, comp) {
    var s = Math.max(0, start), e = Math.min(comp.duration, start + dur);
    if (e <= s) e = Math.min(comp.duration, s + comp.frameDuration);
    layer.startTime = 0; layer.inPoint = s; layer.outPoint = e;
    return layer;
};
// Solid footage reused per size+color so the project stays clean.
EF.solidItem = function (comp, name, color) {
    var folder = EF.projectFolder("EditForge Solids");
    for (var i = 1; i <= folder.numItems; i++) {
        var it = folder.item(i);
        if (it.name === name && it.width === comp.width && it.height === comp.height && it.mainSource instanceof SolidSource) return it;
    }
    return null;
};
EF.solid = function (ctx, name, color, start, dur, adjustment) {
    var c = ctx.comp, key = name + (adjustment ? "" : " " + color.join("_"));
    var item = EF.solidItem(c, key, color), L;
    if (item) L = c.layers.add(item);
    else {
        L = c.layers.addSolid(color.slice(0, 3), key, c.width, c.height, c.pixelAspect, Math.max(c.duration, 1));
        L.source.parentFolder = EF.projectFolder("EditForge Solids");
    }
    L.name = name;
    if (adjustment) L.adjustmentLayer = true;
    EF.span(L, start, dur, c);
    EF.place(ctx, L);
    return EF.tag(L, name);
};
EF.adj = function (ctx, name, start, dur) {
    var L = EF.solid(ctx, name, [1, 1, 1], start, dur, true);
    L.label = 9;
    return L;
};
// Layers an effect should go on: a fresh adjustment layer, or the selected layers.
EF.carriers = function (ctx, name, start, dur, forceAdj) {
    if (!forceAdj && ctx.target === "sel") {
        var out = [];
        for (var i = 0; i < ctx.sel.length; i++) if (ctx.sel[i].property("ADBE Effect Parade")) out.push(ctx.sel[i]);
        if (out.length) return out;
    }
    return [EF.adj(ctx, name, start, dur)];
};
EF.selFootage = function (ctx, what) {
    var out = [];
    for (var i = 0; i < ctx.sel.length; i++) {
        var L = ctx.sel[i];
        if (L instanceof AVLayer && L.source && !(L.source.mainSource instanceof SolidSource) && !L.adjustmentLayer) out.push(L);
    }
    if (!out.length) throw new Error("Select one or more video clip layers first" + (what ? " (" + what + ")" : "") + ".");
    return out;
};

// ---------------------------------------------------------------- properties
EF.find = function (group, key) {
    if (!group || !group.numProperties) return null;
    for (var i = 1; i <= group.numProperties; i++) {
        var q = group.property(i);
        if (q.name === key || q.matchName === key) return q;
    }
    for (var j = 1; j <= group.numProperties; j++) {
        var g = group.property(j);
        if (g.propertyType !== PropertyType.PROPERTY) { var r = EF.find(g, key); if (r) return r; }
    }
    return null;
};
// value forms: plain | {k:[[t,v],...], e:"ease"} | {x:"expression"}
EF.setv = function (p, v) {
    if (v === null || v === undefined) return;
    if (v.k) { EF.keys(p, v.k, v.e); if (v.x) p.expression = v.x; return; }
    if (v.x !== undefined && !(v instanceof Array)) { if (v.v !== undefined) p.setValue(v.v); p.expression = v.x; return; }
    p.setValue(v);
};
EF.set = function (group, props) {
    for (var k in props) {
        if (!props.hasOwnProperty(k)) continue;
        var p = (typeof k === "string" && /^#\d+$/.test(k)) ? group.property(parseInt(k.substr(1), 10)) : EF.find(group, k);
        if (!p) { EF.warn("missing property '" + k + "' on " + group.name); continue; }
        try { EF.setv(p, props[k]); } catch (e) { EF.warn("could not set '" + k + "' on " + group.name + ": " + e.message); }
    }
    return group;
};
EF.fxParade = function (layer) { return layer.property("ADBE Effect Parade"); };
// Effects that only render on the GPU renderer: switch a CPU-only project to CUDA once (and say so).
EF.GPU_ONLY = { "Mettle SkyBox Chromatic Aberrat": 1, "PEDG2": 1 };
EF.ensureGPU = function () {
    try {
        if (app.project.gpuAccelType !== GpuAccelType.SOFTWARE) return;
        var av = app.availableGPUAccelTypes;
        for (var i = 0; i < av.length; i++) if (av[i] !== GpuAccelType.SOFTWARE) {
            app.project.gpuAccelType = av[i];
            EF.notice = "project renderer switched to GPU (needed for RGB split / Deep Glow)";
            return;
        }
        EF.warn("This effect needs GPU acceleration but no GPU renderer is available.");
    } catch (e) { }
};
// Add an effect, rename it, set its properties. Returns the effect (valid until the next addProperty on this layer).
EF.fx = function (layer, match, props, name) {
    if (EF.GPU_ONLY[match]) EF.ensureGPU();
    var fx = EF.fxParade(layer).addProperty(match);
    if (name) fx.name = name;
    if (props) EF.set(fx, props);
    return fx;
};
EF.getFx = function (layer, name) { return EF.fxParade(layer).property(name); };
EF.slider = function (layer, name, val) { return EF.fx(layer, "ADBE Slider Control", { "Slider": val }, name); };
EF.checkbox = function (layer, name, val) { return EF.fx(layer, "ADBE Checkbox Control", { "Checkbox": val ? 1 : 0 }, name); };
EF.colorCtl = function (layer, name, col) { return EF.fx(layer, "ADBE Color Control", { "Color": col }, name); };
EF.tr = function (layer, key) { return layer.property("ADBE Transform Group").property(key); };

// ---------------------------------------------------------------- keyframes + easing
// e: "linear" | "hold" | "easy" | "snap" | "in" (accelerate into next key) | "out" (decelerate) | [outInfluence, inInfluence]
EF.easeDims = function (p) {
    var t = p.propertyValueType;
    if (t === PropertyValueType.TwoD_SPATIAL || t === PropertyValueType.ThreeD_SPATIAL) return 1;
    if (t === PropertyValueType.TwoD) return 2;
    if (t === PropertyValueType.ThreeD) return 3;
    return 1;
};
EF.ease = function (p, k, inInf, outInf) {
    var n = EF.easeDims(p), ein = [], eout = [];
    for (var i = 0; i < n; i++) {
        ein.push(new KeyframeEase(0, EF.clamp(inInf, 0.1, 100)));
        eout.push(new KeyframeEase(0, EF.clamp(outInf, 0.1, 100)));
    }
    try { p.setTemporalEaseAtKey(k, ein, eout); } catch (e) { }
};
EF.EASES = { easy: [33, 33], snap: [92, 92], smooth: [75, 75], "in": [85, 0.1], out: [0.1, 85], hard: [97, 97] };
// keys: [[time, value, (optional per-key ease name)] ...]
EF.keys = function (p, keys, e) {
    for (var i = 0; i < keys.length; i++) p.setValueAtTime(keys[i][0], keys[i][1]);
    for (var m = 0; m < keys.length; m++) {
        var k = p.nearestKeyIndex(keys[m][0]);
        var mode = keys[m][2] || e || "easy";
        if (mode === "linear") { p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); continue; }
        if (mode === "hold") { p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.HOLD); continue; }
        var pair = (mode instanceof Array) ? mode : (EF.EASES[mode] || EF.EASES.easy);
        // pair = [outgoing influence of this key, incoming influence of this key, optional "hold" (hold after this key)]
        p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, pair[2] === "hold" ? KeyframeInterpolationType.HOLD : KeyframeInterpolationType.BEZIER);
        EF.ease(p, k, pair[1], pair[0]);
        if (p.isSpatial) { try { p.setSpatialAutoBezierAtKey(k, false); p.setSpatialContinuousAtKey(k, false); p.setSpatialTangentsAtKey(k, [0, 0, 0], [0, 0, 0]); } catch (e2) { } }
    }
};
// Common shorthands: symmetric bump a->b->a around a centre time
EF.bump = function (t0, tc, t1, base, peak, e) { return { k: [[t0, base, e || "out"], [tc, peak, e || "snap"], [t1, base, e || "in"]] }; };

// ---------------------------------------------------------------- text
EF.fonts = null;
EF.loadFonts = function () {
    if (EF.fonts) return EF.fonts;
    var s = EF.readText(EF.root.fsName + "/assets/fonts/fonts.json");
    EF.fonts = []; try { EF.fonts = EF.json.parse(s) || []; } catch (e) { }
    return EF.fonts;
};
EF.fontByFamily = function (fam) {
    var f = EF.loadFonts();
    for (var i = 0; i < f.length; i++) if (f[i].family === fam || f[i].ps === fam) return f[i].ps;
    return fam;
};
// Create a centered text layer. o: {font, size, color, stroke, strokeColor, strokeWidth, tracking, caps, justify}
EF.textLayer = function (ctx, str, o, start, dur) {
    o = o || {};
    var c = ctx.comp;
    if (o.caps) str = String(str).toUpperCase();
    var L = c.layers.addText(str);
    var sp = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = sp.value;
    td.resetCharStyle(); td.resetParagraphStyle();
    td.fontSize = o.size || 110;
    td.fillColor = (o.color || [1, 1, 1]).slice(0, 3);
    td.applyFill = o.fill !== false;
    if (o.font) { try { td.font = EF.fontByFamily(o.font); } catch (e) { EF.warn("font not found: " + o.font); } }
    if (o.stroke) { td.applyStroke = true; td.strokeColor = (o.strokeColor || [0, 0, 0]).slice(0, 3); td.strokeWidth = o.strokeWidth || 4; td.strokeOverFill = !!o.strokeOver; }
    else td.applyStroke = false;
    td.tracking = o.tracking || 0;
    td.justification = o.justify || ParagraphJustification.CENTER_JUSTIFY;
    sp.setValue(td);
    // anchor to visual centre, then place
    var r = L.sourceRectAtTime(0, false);
    EF.tr(L, "ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
    EF.tr(L, "ADBE Position").setValue(o.pos || [ctx.cx, ctx.cy]);
    EF.span(L, start === undefined ? ctx.t : start, dur === undefined ? Math.max(ctx.comp.duration - ctx.t, ctx.fd) : dur, c);
    EF.place(ctx, L);
    return EF.tag(L, "Text");
};
// text animator helper (re-fetches the animator each step: AE invalidates refs after addProperty)
EF.animator = function (L, name, props, selType) {
    var anims = function () { return L.property("ADBE Text Properties").property("ADBE Text Animators"); };
    var a = anims().addProperty("ADBE Text Animator"); a.name = name;
    var get = function () { return anims().property(name); };
    for (var k in props) if (props.hasOwnProperty(k)) get().property("ADBE Text Animator Properties").addProperty(k);
    for (var k2 in props) if (props.hasOwnProperty(k2)) EF.setv(get().property("ADBE Text Animator Properties").property(k2), props[k2]);
    var sel = get().property("ADBE Text Selectors").addProperty(selType || "ADBE Text Selector");
    return { get: get, sel: function () { return get().property("ADBE Text Selectors").property(1); } };
};

// ---------------------------------------------------------------- masks / shapes
EF.shapePath = function (pts, closed, inT, outT) {
    var s = new Shape(); s.vertices = pts; s.closed = closed !== false;
    if (inT) s.inTangents = inT; if (outT) s.outTangents = outT;
    return s;
};
EF.ellipse = function (cx, cy, rx, ry) {
    var k = 0.5523;
    return EF.shapePath([[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]], true,
        [[-rx * k, 0], [0, -ry * k], [rx * k, 0], [0, ry * k]], [[rx * k, 0], [0, ry * k], [-rx * k, 0], [0, -ry * k]]);
};
EF.rect = function (cx, cy, w, h) { return EF.shapePath([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]); };
EF.star = function (cx, cy, r, inner, points) {
    var pts = [];
    for (var i = 0; i < points * 2; i++) {
        var a = -Math.PI / 2 + i * Math.PI / points, rr = (i % 2) ? r * inner : r;
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return EF.shapePath(pts);
};
EF.poly = function (cx, cy, r, sides, rot) {
    var pts = [];
    for (var i = 0; i < sides; i++) { var a = (rot || -Math.PI / 2) + i * 2 * Math.PI / sides; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return EF.shapePath(pts);
};
EF.addMask = function (layer, shapeOrKeys, feather, mode, name) {
    var m = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    if (name) m.name = name;
    m.maskMode = mode || MaskMode.ADD;
    var path = m.property("ADBE Mask Shape");
    if (shapeOrKeys.k) EF.keys(path, shapeOrKeys.k, shapeOrKeys.e); else path.setValue(shapeOrKeys);
    if (feather) m.property("ADBE Mask Feather").setValue([feather, feather]);
    return m;
};

// ---------------------------------------------------------------- markers
EF.markerTimes = function (ctx) {
    var out = [], src = [];
    for (var i = 0; i < ctx.sel.length; i++) src.push(ctx.sel[i].property("ADBE Marker"));
    if (!src.length && ctx.comp.markerProperty) src.push(ctx.comp.markerProperty);
    for (var j = 0; j < src.length; j++) {
        var mp = src[j]; if (!mp) continue;
        for (var k = 1; k <= mp.numKeys; k++) out.push(mp.keyTime(k));
    }
    out.sort(function (a, b) { return a - b; });
    var dedup = [];
    for (var m = 0; m < out.length; m++) if (!dedup.length || Math.abs(out[m] - dedup[dedup.length - 1]) > 0.001) dedup.push(out[m]);
    return dedup;
};
