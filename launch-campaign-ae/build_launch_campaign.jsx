/*
  Launch Campaign — After Effects builder
  ---------------------------------------
  Rebuilds the 10.13s "Many Leads ≠ Many Clients" motion piece in the Aerchain palette.
  Run in After Effects: File > Scripts > Run Script File... and pick this file.
  Creates a project folder "Launch Campaign (Aerchain)" with:
    MAIN_Launch_Campaign (1920x1080, 30fps, 10.133s)
      S1_Button   0.00–3.30   orb -> "Launch Campaign" button, click, dashboard cards fly in
      BEAM        2.85–3.27   light-beam wipe
      S2_Leads    3.00–5.10   avatar bubbles (leads) flood in
      S3_Statement 4.80–7.05  typewriter "Many Leads ≠ Many Clients"
      S4_CPL      6.90–10.13  "Marketing celebrates low CPLs" + Generated Leads chart, dolly out
    Avatar (260x260 precomp reused in S2)
  Fonts: Inter (Medium / SemiBold / Bold). Install Inter first or AE will substitute.
  Written for AE 2022 or newer (JavaScript expression engine).
*/
(function () {
    // ---------- palette (Aerchain) ----------
    function C(hex) {
        hex = hex.replace("#", "");
        return [parseInt(hex.substr(0, 2), 16) / 255, parseInt(hex.substr(2, 2), 16) / 255, parseInt(hex.substr(4, 2), 16) / 255];
    }
    var COL = {
        accent: C("EE5A29"), ink: C("15161B"), black: C("0B0B0B"), paper: C("F0EEEA"),
        border: C("33343A"), soft: C("B9B9C2"), mid: C("8A8A93"), green: C("1F9D55"), white: [1, 1, 1],
        inkDeep: C("1E1F26")
    };
    var FONT = { med: "Inter-Medium", semi: "Inter-SemiBold", bold: "Inter-Bold" };
    var W = 1920, H = 1080, FPS = 30, DUR = 304 / 30;

    app.beginUndoGroup("Build Launch Campaign");
    var proj = app.project || app.newProject();
    var folder = proj.items.addFolder("Launch Campaign (Aerchain)");

    // ---------- generic helpers ----------
    function newComp(name, dur, w, h) {
        var c = proj.items.addComp(name, w || W, h || H, 1, dur, FPS);
        c.parentFolder = folder;
        c.bgColor = COL.black;
        c.motionBlur = true;
        return c;
    }
    function tr(l, m) { return l.property("ADBE Transform Group").property(m); }
    function pos(l) { return tr(l, "ADBE Position"); }
    function scl(l) { return tr(l, "ADBE Scale"); }
    function opa(l) { return tr(l, "ADBE Opacity"); }
    function anc(l) { return tr(l, "ADBE Anchor Point"); }

    function setEase(prop, k, inInf, outInf) {
        for (var n = 1; n <= 3; n++) {
            try {
                var a = [], b = [];
                for (var i = 0; i < n; i++) { a.push(new KeyframeEase(0, inInf)); b.push(new KeyframeEase(0, outInf)); }
                prop.setTemporalEaseAtKey(k, a, b);
                return;
            } catch (e) { }
        }
    }
    // keys: [[time, value], ...]; mode: "ease" (easy ease), "out" (fast start, soft landing), "linear"
    function anim(prop, keys, mode) {
        var first = prop.numKeys + 1, i, k;
        for (i = 0; i < keys.length; i++) prop.setValueAtTime(keys[i][0], keys[i][1]);
        for (k = 1; k <= prop.numKeys; k++) {
            if (mode === "linear") prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR);
            else if (mode === "out") setEase(prop, k, 90, 10);
            else setEase(prop, k, 75, 75);
        }
        return first;
    }
    function fx(l, match) { return l.property("ADBE Effect Parade").addProperty(match); }
    function blur(l, v) { var b = fx(l, "ADBE Gaussian Blur 2"); b.property(1).setValue(v); try { b.property(3).setValue(1); } catch (e) { } return b; }
    function ramp(l, p1, c1, p2, c2, radial) {
        var r = fx(l, "ADBE Ramp");
        r.property(1).setValue(p1); r.property(2).setValue(c1);
        r.property(3).setValue(p2); r.property(4).setValue(c2);
        r.property(5).setValue(radial ? 2 : 1);
        return r;
    }

    // shape helpers
    function shapeLayer(comp, name) { var l = comp.layers.addShape(); l.name = name; return l; }
    function grp(l, name) { var g = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = name; return g; }
    function gc(g) { return g.property("ADBE Vectors Group"); }
    function gpos(g, p) { g.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue(p); }
    function addRect(g, w, h, r) {
        var p = gc(g).addProperty("ADBE Vector Shape - Rect");
        p.property("ADBE Vector Rect Size").setValue([w, h]);
        p.property("ADBE Vector Rect Roundness").setValue(r || 0);
        return p;
    }
    function addEllipse(g, w, h) { var p = gc(g).addProperty("ADBE Vector Shape - Ellipse"); p.property("ADBE Vector Ellipse Size").setValue([w, h]); return p; }
    function addPath(g, shp) { var p = gc(g).addProperty("ADBE Vector Shape - Group"); p.property("ADBE Vector Shape").setValue(shp); return p; }
    function addFill(g, col, op) {
        var f = gc(g).addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(col);
        if (op !== undefined) f.property("ADBE Vector Fill Opacity").setValue(op);
        return f;
    }
    function addStroke(g, col, w, op) {
        var s = gc(g).addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(col);
        s.property("ADBE Vector Stroke Width").setValue(w);
        if (op !== undefined) s.property("ADBE Vector Stroke Opacity").setValue(op);
        return s;
    }
    function polyShape(pts, closed) { var s = new Shape(); s.vertices = pts; s.closed = closed !== false; return s; }
    function smoothShape(pts) {
        var s = new Shape(), n = pts.length, ins = [], outs = [];
        for (var i = 0; i < n; i++) {
            var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
            var tx = (b[0] - a[0]) / 6, ty = (b[1] - a[1]) / 6;
            if (i === 0 || i === n - 1) { tx = tx * 2; ty = ty * 2; }
            ins.push([-tx, -ty]); outs.push([tx, ty]);
        }
        s.vertices = pts; s.inTangents = ins; s.outTangents = outs; s.closed = false;
        return s;
    }

    // text helpers
    function text(comp, str, size, col, font, name) {
        var l = comp.layers.addText(str);
        if (name) l.name = name;
        var sp = l.property("ADBE Text Properties").property("ADBE Text Document");
        var d = sp.value;
        d.fontSize = size;
        d.applyFill = true;
        d.fillColor = col;
        d.applyStroke = false;
        try { d.font = font; } catch (e) { }
        d.justification = ParagraphJustification.CENTER_JUSTIFY;
        d.tracking = -10;
        sp.setValue(d);
        anc(l).expression = "var r=sourceRectAtTime(time,false);[r.left+r.width/2,r.top+r.height/2]";
        return l;
    }
    // parent a layer to a card and make it inherit the card's opacity
    function child(l, parent, rel) {
        l.parent = parent;
        pos(l).setValue(rel);
        opa(l).expression = "value*parent.transform.opacity/100";
        return l;
    }
    function label(comp, parent, str, size, col, font, rel) { return child(text(comp, str, size, col, font), parent, rel); }
    function ring(comp, parent, rel, d, col, arcPct) {
        var l = shapeLayer(comp, "Ring");
        var g = grp(l, "Track"); addEllipse(g, d, d); addStroke(g, COL.border, 5);
        var g2 = grp(l, "Arc"); addEllipse(g2, d, d);
        var trim = gc(g2).addProperty("ADBE Vector Filter - Trim");
        trim.property("ADBE Vector Trim End").setValue(arcPct);
        addStroke(g2, col, 5);
        // put arc on top
        g2.moveTo(1);
        return child(l, parent, rel);
    }
    function bars(comp, parent, rel, heights, col, w, gap) {
        var l = shapeLayer(comp, "Bars");
        for (var i = 0; i < heights.length; i++) {
            var g = grp(l, "Bar " + (i + 1));
            addRect(g, w, heights[i], 4);
            addFill(g, (i === 0 ? col : COL.mid), 100);
            gpos(g, [(i - (heights.length - 1) / 2) * (w + gap), -heights[i] / 2]);
        }
        return child(l, parent, rel);
    }
    function cardShape(comp, name, w, h, r, fillOp) {
        var l = shapeLayer(comp, name);
        var g = grp(l, "Card");
        addRect(g, w, h, r || 22);
        addFill(g, COL.ink, fillOp === undefined ? 88 : fillOp);
        addStroke(g, COL.border, 2);
        l.motionBlur = true;
        return l;
    }
    // fly-in from outside the frame towards (x,y), then a slow outward drift (parallax)
    function flyIn(l, x, y, t0, depth) {
        var dx = (x - 960) * 0.35, dy = (y - 540) * 0.35;
        anim(pos(l), [[t0, [x + dx, y + dy]], [t0 + 0.5, [x, y]]], "out");
        pos(l).expression = "value + [" + (dx * 0.07 * depth).toFixed(2) + "," + (dy * 0.07 * depth).toFixed(2) + "]*Math.max(0,time-" + (t0 + 0.5) + ")";
        anim(scl(l), [[t0, [70, 70, 100]], [t0 + 0.5, [100, 100, 100]]], "out");
        anim(opa(l), [[t0, 0], [t0 + 0.3, 100]], "ease");
    }
    function arrowShape() { // cursor arrow, tip at (0,0)
        return polyShape([[0, 0], [0, 46], [12, 35], [21, 54], [29, 50], [20, 32], [36, 32]], true);
    }
    function planeShape() { // paper-plane cursor
        return polyShape([[0, 0], [-44, 14], [-26, 20], [-20, 40]], true);
    }

    // =====================================================================
    // Avatar precomp
    // =====================================================================
    var AV = newComp("Avatar", DUR + 1, 260, 260);
    (function () {
        var l = shapeLayer(AV, "Avatar");
        var head = grp(l, "Head"); addEllipse(head, 70, 70); addStroke(head, COL.accent, 7); gpos(head, [0, -24]);
        var body = grp(l, "Body"); addRect(body, 128, 60, 30); addFill(body, COL.white); addStroke(body, COL.accent, 7); gpos(body, [0, 56]);
        var disc = grp(l, "Disc"); addEllipse(disc, 220, 220); addFill(disc, COL.white); addStroke(disc, COL.accent, 7);
        var halo = grp(l, "Halo"); addEllipse(halo, 250, 250); addFill(halo, COL.accent, 22);
        pos(l).setValue([130, 130]);
    })();

    // =====================================================================
    // S1 — orb, Launch Campaign button, click, dashboard cards
    // =====================================================================
    var S1 = newComp("S1_Button", 3.3);
    (function () {
        var bg = S1.layers.addSolid(COL.black, "BG Black", W, H, 1, 3.3);

        var glow = shapeLayer(S1, "Glow");
        var gg = grp(glow, "Glow"); addEllipse(gg, 1150, 760); addFill(gg, COL.accent, 100);
        blur(glow, 220);
        pos(glow).setValue([960, 540]);
        anim(opa(glow), [[0.4, 0], [1.0, 80], [1.58, 80], [1.64, 100], [1.95, 80]], "ease");
        anim(scl(glow), [[0.4, [55, 55, 100]], [1.0, [100, 100, 100]]], "out");

        // orb -> pill
        var btn = shapeLayer(S1, "Button");
        var bgp = grp(btn, "Pill");
        var rect = addRect(bgp, 180, 180, 90);
        addFill(bgp, COL.ink, 92);
        var stroke = addStroke(bgp, COL.accent, 3);
        var hi = grp(btn, "Highlight");
        var rect2 = addRect(hi, 170, 170, 85);
        addStroke(hi, COL.white, 1.5, 45);
        hi.moveTo(1);
        rect2.property("ADBE Vector Rect Size").expression = "var s=content(\"Pill\").content(1).size; [s[0]-10,s[1]-10]";
        rect2.property("ADBE Vector Rect Roundness").expression = "content(\"Pill\").content(1).roundness-5";
        anim(rect.property("ADBE Vector Rect Size"), [[0.45, [180, 180]], [0.95, [440, 88]]], "out");
        anim(rect.property("ADBE Vector Rect Roundness"), [[0.45, 90], [0.95, 44]], "out");
        anim(stroke.property("ADBE Vector Stroke Width"), [[1.55, 3], [1.62, 7], [1.9, 3]], "ease");
        pos(btn).setValue([960, 540]);
        anim(opa(btn), [[0.4, 0], [0.6, 100]], "ease");
        anim(scl(btn), [[1.55, [100, 100, 100]], [1.62, [95, 95, 100]], [1.76, [100, 100, 100]]], "ease");

        var lbl = text(S1, "Launch Campaign", 34, COL.white, FONT.med, "Button Label");
        lbl.parent = btn; pos(lbl).setValue([0, 0]);
        anim(opa(lbl), [[0.9, 0], [1.1, 100]], "ease");

        // dashboard cards (2.0s ->)
        var cards = [
            { n: "Card Platforms", x: 520, y: 70, w: 470, h: 170, t: 2.00, d: 1.0, far: false },
            { n: "Card Campaigns", x: 1360, y: 140, w: 380, h: 230, t: 2.06, d: 1.0, far: false },
            { n: "Pill Spain", x: 1770, y: 180, w: 230, h: 84, t: 2.12, d: 1.4, far: false },
            { n: "Card Audience", x: 190, y: 470, w: 370, h: 160, t: 2.18, d: 0.7, far: true },
            { n: "Tile Meta", x: 480, y: 910, w: 250, h: 220, t: 2.10, d: 1.3, far: false },
            { n: "Card Reach", x: 1100, y: 960, w: 420, h: 290, t: 2.24, d: 1.0, far: false },
            { n: "Pill USA", x: 1500, y: 820, w: 240, h: 60, t: 2.30, d: 0.8, far: true },
            { n: "Card Preview", x: 1860, y: 480, w: 220, h: 260, t: 2.16, d: 0.7, far: true },
            { n: "Tile Google", x: 1750, y: 960, w: 130, h: 130, t: 2.36, d: 1.2, far: false }
        ];
        var L = {};
        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            var l = cardShape(S1, c.n, c.w, c.h, c.h < 100 ? c.h / 2 : 22);
            flyIn(l, c.x, c.y, c.t, c.d);
            if (c.far) blur(l, 6);
            L[c.n] = l;
        }
        // card contents
        bars(S1, L["Card Platforms"], [-60, 60], [110, 80, 95], COL.accent, 40, 70);
        label(S1, L["Card Platforms"], "All Platforms", 18, COL.soft, FONT.med, [-60, 74]);
        label(S1, L["Card Campaigns"], "Campaigns", 26, COL.white, FONT.semi, [-80, -80]);
        ring(S1, L["Card Campaigns"], [110, 20], 90, COL.accent, 70);
        label(S1, L["Pill Spain"], "Spain ▾", 30, COL.soft, FONT.med, [0, 0]);
        label(S1, L["Card Audience"], "800+ Target Audience", 22, COL.soft, FONT.med, [0, -30]);
        label(S1, L["Tile Meta"], "Meta", 44, COL.accent, FONT.bold, [0, 0]);          // swap in a logo if needed
        label(S1, L["Card Reach"], "103.1k", 28, COL.white, FONT.semi, [-40, -100]);
        label(S1, L["Pill USA"], "USA ▾", 22, COL.soft, FONT.med, [0, 0]);
        label(S1, L["Tile Google"], "G", 48, COL.accent, FONT.bold, [0, 0]);

        // cursor
        var cur = shapeLayer(S1, "Cursor");
        var cg = grp(cur, "Arrow"); addPath(cg, arrowShape()); addFill(cg, COL.accent); addStroke(cg, COL.white, 2);
        anim(pos(cur), [[0.5, [1180, 720]], [1.0, [1070, 640]], [1.55, [1030, 575]], [1.75, [1030, 575]], [2.4, [1120, 700]]], "ease");
        anim(opa(cur), [[0.45, 0], [0.6, 100]], "ease");
        cur.motionBlur = true;

        // paper plane at the top
        var pl = shapeLayer(S1, "Paper Plane");
        var pg = grp(pl, "Plane"); addPath(pg, planeShape()); addFill(pg, COL.accent);
        anim(pos(pl), [[2.2, [880, -60]], [2.9, [1010, 90]]], "out");
        anim(opa(pl), [[2.2, 0], [2.35, 100]], "ease");
        pl.motionBlur = true;
    })();

    // =====================================================================
    // S2 — leads flood in (avatar bubbles)
    // =====================================================================
    var S2 = newComp("S2_Leads", 2.1);
    (function () {
        var bg = S2.layers.addSolid(COL.paper, "BG Gradient", W, H, 1, 2.1);
        ramp(bg, [960, 360], COL.paper, [960, 1080], COL.accent, false);

        // background bubbles: x, y, scale, opacity, blur, rise px/s
        var bub = [
            [140, 300, 55, 45, 10, 18], [330, 760, 85, 50, 6, 26], [420, 160, 35, 35, 12, 14], [610, 960, 60, 40, 8, 22],
            [820, 120, 40, 40, 10, 16], [1110, 170, 38, 35, 12, 15], [1330, 760, 30, 45, 4, 20], [1480, 140, 45, 40, 10, 17],
            [1620, 660, 70, 45, 6, 24], [1820, 330, 50, 40, 10, 19], [1880, 900, 90, 45, 8, 28], [230, 1010, 95, 40, 10, 30],
            [960, 980, 30, 50, 3, 20], [1210, 980, 55, 35, 8, 22], [700, 260, 28, 40, 6, 14], [1700, 980, 40, 40, 6, 20]
        ];
        for (var i = 0; i < bub.length; i++) {
            var b = bub[i];
            var l = S2.layers.add(AV); l.name = "Bubble " + (i + 1);
            pos(l).setValue([b[0], b[1]]);
            pos(l).expression = "value + [Math.sin(time*1.3+" + i + ")*6, -" + b[5] + "*time]";
            scl(l).setValue([b[2], b[2], 100]);
            anim(opa(l), [[0, 0], [0.4, b[3]]], "ease");
            blur(l, b[4]);
        }
        // hero avatars
        var hero = [[700, 470, 66, 0.15], [1220, 470, 66, 0.25], [960, 440, 100, 0.05]];
        for (var j = 0; j < hero.length; j++) {
            var h = hero[j];
            var al = S2.layers.add(AV); al.name = "Hero Avatar " + (j + 1);
            pos(al).setValue([h[0], h[1]]);
            pos(al).expression = "value + [0, -12*time]";
            anim(scl(al), [[h[3], [0, 0, 100]], [h[3] + 0.45, [h[2], h[2], 100]], [2.1, [h[2] * 1.05, h[2] * 1.05, 100]]], "out");
        }
        // paper-plane cursor across the bottom
        var pl = shapeLayer(S2, "Paper Plane");
        var pg = grp(pl, "Plane"); addPath(pg, planeShape()); addFill(pg, COL.accent);
        tr(pl, "ADBE Rotate Z").setValue(-70);
        anim(pos(pl), [[0.3, [260, 900]], [1.6, [1320, 780]]], "ease");
        pl.motionBlur = true;
    })();

    // =====================================================================
    // S3 — typewriter "Many Leads ≠ Many Clients"
    // =====================================================================
    var S3 = newComp("S3_Statement", 2.25);
    (function () {
        var bg = S3.layers.addSolid(COL.paper, "BG Gradient", W, H, 1, 2.25);
        ramp(bg, [960, 360], COL.paper, [960, 1080], COL.accent, false);

        var rig = S3.layers.addNull(); rig.name = "Pill Rig";
        anim(pos(rig), [[0.0, [960, 860]], [0.5, [960, 600]]], "out");
        anim(pos(rig), [[1.5, [960, 560]], [2.05, [960, 430]]], "ease");
        anim(opa(rig), [[1.85, 100], [2.05, 0]], "ease");

        var copy = "Many Leads \\u2260 Many Clients";
        var txt = text(S3, "Many Leads ≠ Many Clients", 52, COL.ink, FONT.semi, "Statement Text");
        txt.property("ADBE Text Properties").property("ADBE Text Document").expression =
            "var s=\"" + copy + "\";var n=Math.max(0,Math.floor((time-0.2)*25));s.substr(0,n);";

        var sizeExpr = "var r=thisComp.layer(\"Statement Text\").sourceRectAtTime(time,false);[Math.max(84,r.width+96),84]";

        var glow = shapeLayer(S3, "Pill Glow");
        var gg = grp(glow, "Glow"); var gr = addRect(gg, 200, 120, 60); addFill(gg, COL.accent, 45);
        gr.property("ADBE Vector Rect Size").expression = "var s=" + sizeExpr + ";[s[0]+50,s[1]+50]";
        blur(glow, 40);

        var pill = shapeLayer(S3, "Pill");
        var pg = grp(pill, "Pill"); var pr = addRect(pg, 200, 84, 42); addFill(pg, COL.white);
        pr.property("ADBE Vector Rect Size").expression = sizeExpr;

        var parts = [glow, pill, txt];
        for (var i = 0; i < parts.length; i++) {
            parts[i].parent = rig; pos(parts[i]).setValue([0, 0]);
            opa(parts[i]).expression = "value*thisComp.layer(\"Pill Rig\").transform.opacity/100*(time>0.15?1:0)";
        }
        txt.moveToBeginning();
    })();

    // =====================================================================
    // S4 — "Marketing celebrates low CPLs" + Generated Leads chart
    // =====================================================================
    var S4D = DUR - 6.9;
    var S4 = newComp("S4_CPL", S4D);
    (function () {
        var light = S4.layers.addSolid(COL.paper, "BG Light", W, H, 1, S4D);
        ramp(light, [960, 380], COL.paper, [960, 1080], COL.accent, false);

        var dark = S4.layers.addSolid(COL.ink, "BG Dark", W, H, 1, S4D);
        ramp(dark, [960, 200], COL.inkDeep, [960, 1080], COL.black, true);
        anim(opa(dark), [[1.35, 100], [1.65, 0]], "ease");

        var rig = S4.layers.addNull(); rig.name = "Dolly Rig";
        anim(pos(rig), [[0.6, [1000, 700]], [1.4, [960, 640]], [S4D, [960, 620]]], "out");
        anim(scl(rig), [[0.6, [140, 140, 100]], [1.4, [128, 128, 100]], [S4D, [100, 100, 100]]], "out");

        // card behind the chart
        var bezel = shapeLayer(S4, "Card Bezel");
        var bz = grp(bezel, "Bezel"); addRect(bz, 1130, 620, 52); addFill(bz, COL.white, 55);
        blur(bezel, 2);
        child(bezel, rig, [0, 10]);
        anim(opa(bezel), [[1.35, 0], [1.6, 100]], "ease");

        var card = shapeLayer(S4, "Card Generated Leads");
        var cg = grp(card, "Card"); addRect(cg, 1060, 550, 36); addFill(cg, COL.ink, 100); addStroke(cg, COL.accent, 3, 60);
        child(card, rig, [0, 10]);
        anim(opa(card), [[1.35, 0], [1.6, 100]], "ease");
        anim(scl(card), [[1.35, [112, 112, 100]], [1.7, [100, 100, 100]]], "out");
        var ttl = label(S4, card, "Generated Leads", 30, COL.white, FONT.med, [-370, -225]);
        label(S4, card, "▲", 22, COL.green, FONT.bold, [-230, -225]);
        tr(bezel, "ADBE Scale").expression = "thisComp.layer(\"Card Generated Leads\").transform.scale";

        // chart
        var hs = [0.05, 0.35, 0.55, 0.36, 0.30, 0.55, 0.62, 0.56, 0.86];
        var pts = [];
        for (var i = 0; i < hs.length; i++) pts.push([-450 + i * 900 / (hs.length - 1), 150 - hs[i] * 330]);

        var area = shapeLayer(S4, "Chart Area");
        var ag = grp(area, "Area");
        var areaShape = smoothShape(pts);
        var v = areaShape.vertices, it = areaShape.inTangents, ot = areaShape.outTangents;
        v.push([450, 160]); v.push([-450, 160]); it.push([0, 0]); it.push([0, 0]); ot.push([0, 0]); ot.push([0, 0]);
        areaShape.vertices = v; areaShape.inTangents = it; areaShape.outTangents = ot; areaShape.closed = true;
        addPath(ag, areaShape); addFill(ag, COL.accent, 45);
        child(area, rig, [0, 50]);
        var wipe = fx(area, "ADBE Linear Wipe");
        wipe.property(2).setValue(270);
        anim(wipe.property(1), [[0.6, 100], [1.3, 0]], "ease");

        var line = shapeLayer(S4, "Chart Line");
        var lg = grp(line, "Line"); addPath(lg, smoothShape(pts));
        var trim = gc(lg).addProperty("ADBE Vector Filter - Trim");
        var st = addStroke(lg, COL.accent, 6);
        try { st.property("ADBE Vector Stroke Line Cap").setValue(2); } catch (e) { }
        anim(trim.property("ADBE Vector Trim End"), [[0.6, 0], [1.3, 100]], "ease");
        child(line, rig, [0, 50]);

        var dot = shapeLayer(S4, "End Dot");
        var dg = grp(dot, "Dot"); addEllipse(dg, 26, 26); addFill(dg, COL.white); addStroke(dg, COL.accent, 6);
        child(dot, rig, [pts[pts.length - 1][0], pts[pts.length - 1][1] + 50]);
        anim(scl(dot), [[1.25, [0, 0, 100]], [1.45, [100, 100, 100]]], "out");

        // side cards (appear while dollying out)
        var side = [
            { n: "Card CPLs", x: -700, y: 60, w: 420, h: 180, t: 1.6 },
            { n: "Pill +67", x: -760, y: 380, w: 260, h: 110, t: 1.75 },
            { n: "Card Audience", x: 760, y: -200, w: 280, h: 200, t: 1.7 },
            { n: "Tile Bars", x: 770, y: 300, w: 170, h: 170, t: 1.85 }
        ];
        var SC = {};
        for (var k = 0; k < side.length; k++) {
            var s = side[k];
            var cl = cardShape(S4, s.n, s.w, s.h, s.n === "Pill +67" ? 55 : 24, 75);
            child(cl, rig, [s.x, s.y]);
            opa(cl).expression = "";
            anim(opa(cl), [[s.t, 0], [s.t + 0.35, 100]], "ease");
            anim(pos(cl), [[s.t, [s.x * 1.12, s.y]], [s.t + 0.5, [s.x, s.y]]], "out");
            SC[s.n] = cl;
        }
        label(S4, SC["Card CPLs"], "CPLs", 26, COL.white, FONT.semi, [-150, -50]);
        ring(S4, SC["Card CPLs"], [-160, 30], 56, COL.accent, 85);
        label(S4, SC["Card CPLs"], "85%", 24, COL.soft, FONT.med, [-60, 30]);
        ring(S4, SC["Card CPLs"], [40, 30], 56, COL.accent, 60);
        label(S4, SC["Card CPLs"], "$1,658", 24, COL.soft, FONT.med, [140, 30]);
        label(S4, SC["Pill +67"], "+67", 34, COL.white, FONT.semi, [40, 0]);
        label(S4, SC["Card Audience"], "800+", 34, COL.white, FONT.semi, [0, -40]);
        label(S4, SC["Card Audience"], "Target Audience", 20, COL.soft, FONT.med, [0, 10]);
        bars(S4, SC["Tile Bars"], [0, 50], [90, 60, 40], COL.accent, 30, 14);

        // headline (not on the rig)
        var hl = text(S4, "Marketing celebrates low CPLs", 66, COL.white, FONT.semi, "Headline");
        hl.threeDLayer = true;
        anim(pos(hl), [[0.0, [900, 560, 700]], [0.6, [960, 480, 0]]], "out");
        anim(pos(hl), [[1.35, [960, 480, 0]], [1.7, [960, 150, 0]]], "ease");
        anim(tr(hl, "ADBE Rotate Y"), [[0.0, 38], [0.6, 0]], "out");
        anim(scl(hl), [[1.35, [100, 100, 100]], [1.7, [78, 78, 100]]], "ease");
        anim(opa(hl), [[0.0, 0], [0.2, 100]], "ease");
        try {
            var tp = hl.property("ADBE Text Properties").property("ADBE Text Animators");
            var an = tp.addProperty("ADBE Text Animator"); an.name = "Word Reveal";
            an.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
            var sel = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            try { sel.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(3); } catch (e1) { }
            anim(sel.property("ADBE Text Percent Start"), [[0.0, 0], [0.55, 100]], "ease");
        } catch (e2) { }
        // white on dark -> ink on light
        var fill = fx(hl, "ADBE Fill");
        anim(fill.property(3), [[1.4, COL.white], [1.65, COL.ink]], "ease");
    })();

    // =====================================================================
    // MAIN
    // =====================================================================
    var M = newComp("MAIN_Launch_Campaign", DUR);
    var l1 = M.layers.add(S1); l1.startTime = 0;
    var l3 = M.layers.add(S3); l3.startTime = 4.8;
    var l2 = M.layers.add(S2); l2.startTime = 3.0;
    var l4 = M.layers.add(S4); l4.startTime = 6.9;

    // S2 is revealed by a centre-out vertical wipe behind the beam
    var mask = l2.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    function rectMask(x0, x1) { return polyShape([[x0, -10], [x1, -10], [x1, H + 10], [x0, H + 10]], true); }
    anim(mask.property("ADBE Mask Shape"), [[3.0, rectMask(930, 990)], [3.22, rectMask(-20, W + 20)]], "out");
    mask.property("ADBE Mask Feather").setValue([40, 0]);
    // S2 -> S3 dissolve
    anim(opa(l2), [[4.8, 100], [5.1, 0]], "ease");
    var b2 = blur(l2, 0); anim(b2.property(1), [[4.8, 0], [5.1, 30]], "ease");
    // S3 -> S4
    anim(opa(l4), [[6.9, 0], [7.0, 100]], "ease");

    // light beam
    var beam = shapeLayer(M, "Light Beam");
    var outer = grp(beam, "Outer"); addPath(outer, polyShape([[-130, -760], [130, -760], [0, 30]], true)); addFill(outer, COL.accent, 75);
    var core = grp(beam, "Core"); addPath(core, polyShape([[-70, -760], [70, -760], [0, 0]], true)); addFill(core, COL.white);
    core.moveTo(1);
    blur(beam, 10);
    pos(beam).setValue([960, 600]);
    anim(scl(beam), [[2.85, [8, 100, 100]], [2.95, [100, 100, 100]], [3.02, [100, 100, 100]], [3.22, [1400, 140, 100]]], "ease");
    anim(opa(beam), [[2.85, 0], [2.9, 100], [3.1, 100], [3.25, 0]], "ease");
    beam.inPoint = 2.85; beam.outPoint = 3.27;

    try { proj.renderQueue.items.add(M); } catch (e) { }
    M.openInViewer();
    app.endUndoGroup();
    alert("Launch Campaign built. Open MAIN_Launch_Campaign and press space to preview.");
})();
