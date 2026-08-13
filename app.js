(function () {
  "use strict";

  var REST_GAP = 150; /* meters without somewhere to sit before we flag it */
  var state = {
    strideId: localStorage.getItem("approach.stride") || "average",
    profile: loadProfile(),
    crowdLevel: "typical",
    venueId: null, originId: null, sectionId: null, detours: []
  };
  var $ = function (id) { return document.getElementById(id); };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function loadProfile() {
    var defaults = {
      environments: { indoor: true, outdoor: true, mixed: true },
      maxSize: "stadium", maxWalkMinutes: null, maxStairs: null, maxIncline: null,
      needRests: false, needCurbDropoff: false, avoidFullSun: false, needIcebox: false,
      seatingIntegratedOnly: false, sightlineClearOnly: false, companionRequired: false
    };
    try {
      var saved = JSON.parse(localStorage.getItem("approach.profile"));
      if (saved) {
        if (saved.environments) {
          ["indoor", "outdoor", "mixed"].forEach(function (k) { defaults.environments[k] = !!saved.environments[k]; });
        }
        if (saved.maxSize) defaults.maxSize = saved.maxSize;
        ["maxWalkMinutes", "maxStairs", "maxIncline"].forEach(function (k) {
          if (typeof saved[k] === "number") defaults[k] = saved[k];
        });
        ["needRests", "needCurbDropoff", "avoidFullSun", "needIcebox",
         "seatingIntegratedOnly", "sightlineClearOnly", "companionRequired"
        ].forEach(function (k) { defaults[k] = !!saved[k]; });
      }
    } catch (e) { /* ignore malformed saved profile */ }
    return defaults;
  }

  function saveProfile() { localStorage.setItem("approach.profile", JSON.stringify(state.profile)); }
  function stride() {
    var s = STRIDE_PRESETS.filter(function (p) { return p.id === state.strideId; })[0];
    return s || STRIDE_PRESETS[3];
  }
  function venue() { return VENUES.filter(function (v) { return v.id === state.venueId; })[0]; }
  function steps(meters) { return Math.round(meters / stride().meters); }
  function feet(meters) { return Math.round(meters * 3.28084); }
  function minutesFor(meters) { return Math.max(Math.round(meters / 60), meters > 0 ? 1 : 0); }
  function trustLabel(t) {
    return { verified: "Verified route", published: "Venue-published", community: "Community confirmed" }[t] || "Unverified";
  }

  /* ---------- route maths ---------- */

  function sizeRank(cat) { return SIZE_ORDER.indexOf(cat); }

  function walk(legs) {
    var out = { meters: 0, stairs: 0, incline: 0, rests: 0, longestDry: 0 };
    var run = 0;
    legs.forEach(function (l) {
      out.meters += l.meters; out.stairs += l.stairs; out.rests += l.rests;
      out.incline = Math.max(out.incline, l.incline);
      run += l.meters;
      if (l.rests > 0) { out.longestDry = Math.max(out.longestDry, run); run = 0; }
    });
    out.longestDry = Math.max(out.longestDry, run);
    return out;
  }

  function originIsDropoff(o) { return /curbside/i.test(o.kind) && walk(o.segments).stairs === 0; }
  function iceboxStatus(v) { return (v.cooling && v.cooling.icebox) || { status: "none", units: 0 }; }
  /* Only these two states mean a unit is actually ready to hand over today. */
  function hasIcebox(status) { return status === "stocked" || status === "pilot"; }

  /* Every origin-to-seat pairing, so a filter can be satisfied by one real route
     rather than by a venue's best number in each category on different routes. */
  function combos(v) {
    var out = [];
    v.origins.forEach(function (o) {
      v.sections.forEach(function (s) {
        var a = walk(o.segments), b = walk(s.segments);
        out.push({
          origin: o, section: s, meters: a.meters + b.meters, stairs: a.stairs + b.stairs,
          incline: Math.max(a.incline, b.incline), longestDry: Math.max(a.longestDry, b.longestDry)
        });
      });
    });
    return out;
  }

  function comboFailures(c) {
    var p = state.profile, f = [];
    if (p.maxWalkMinutes != null && minutesFor(c.meters) > p.maxWalkMinutes) {
      f.push("Shortest walk is about " + minutesFor(c.meters) + " min");
    }
    if (p.maxStairs != null && c.stairs > p.maxStairs) {
      f.push(p.maxStairs === 0 ? "No step-free route to a seat" : "Fewest stairs on any route is " + c.stairs);
    }
    if (p.maxIncline != null && c.incline > p.maxIncline) f.push("Steepest grade is " + c.incline + "%");
    if (p.needRests && c.longestDry > REST_GAP) f.push(Math.round(c.longestDry) + " m with nowhere to sit");
    if (p.needCurbDropoff && !originIsDropoff(c.origin)) f.push("No step-free drop-off at the doors");
    if (p.seatingIntegratedOnly && c.section.accessibleSeating !== "integrated") f.push("Accessible seating is a segregated platform");
    if (p.sightlineClearOnly && c.section.sightline !== "clear") f.push("Sightlines can be obstructed");
    if (p.companionRequired && !c.section.companionSeating) f.push("No companion seat");
    return f;
  }

  function matchesProfile(v) {
    var p = state.profile, venueReasons = [];
    if (!p.environments[v.environment]) {
      venueReasons.push(v.environment === "outdoor" ? "Outdoor venue"
        : v.environment === "mixed" ? "Mixed indoor/outdoor venue" : "Indoor venue excluded");
    }
    if (sizeRank(v.sizeCategory) > sizeRank(p.maxSize)) venueReasons.push(SIZE_LABELS[v.sizeCategory] + ", larger than your limit");
    if (p.avoidFullSun && v.climate.type === "outdoor-full-sun") venueReasons.push("Approach is in full sun");
    if (p.needIcebox && !hasIcebox(iceboxStatus(v).status)) venueReasons.push("No ICEBOX on site");
    var best = null;
    combos(v).forEach(function (c) {
      var f = comboFailures(c);
      if (best === null || f.length < best.length) best = f;
    });
    var reasons = venueReasons.concat(best || []);
    return { isMatch: reasons.length === 0, reasons: reasons };
  }

  /* ---------- exertion ---------- */

  var EXERTION_SCORE = { low: 0, medium: 1, high: 2 };

  function computeExertion(totalM, maxIncline, totalStairs, v, crowdId) {
    var crowd = CROWD_LEVELS.filter(function (c) { return c.id === crowdId; })[0] || CROWD_LEVELS[1];
    var minutes = minutesFor(totalM);
    var score = EXERTION_SCORE[v.climate.exertionBaseline] || 0;
    if (minutes >= 25) score += 2; else if (minutes >= 15) score += 1;
    if (maxIncline >= 6) score += 1;
    if (totalStairs >= 15) score += 1;
    score += crowd.factor;
    var tier = score >= 4 ? "high" : score >= 2 ? "moderate" : "low";
    var bits = ["about " + minutes + " minute" + (minutes === 1 ? "" : "s") + " of walking"];
    if (maxIncline >= 6) bits.push("a sustained climb");
    if (totalStairs >= 15) bits.push(totalStairs + " stairs");
    var crowdClause = crowd.id === "packed" ? "with a sold-out crowd expected" : crowd.id === "light" ? "with a light crowd expected" : "";
    var tail = tier === "low" ? "Shouldn't raise your body temperature much."
      : tier === "moderate" ? "Likely to raise your body temperature — plan a rest partway."
      : "Likely to raise your body temperature quickly. Plan rest stops and hydration.";
    var parts = [bits.join(", "), CLIMATE_LABELS[v.climate.type]];
    if (crowdClause) parts.push(crowdClause);
    var box = iceboxStatus(v);
    if (tier !== "low") {
      if (hasIcebox(box.status)) tail += " An ICEBOX from " + box.pickup + " will hold cold packs for the whole event.";
      else if (box.status === "byo") tail += " No units here, but staff will re-chill packs you bring.";
      else if (box.status === "proposed") tail += " ICEBOX has been proposed here, but isn't available yet.";
    }
    return { tier: tier, sentence: "Roughly " + parts.join(", ") + ". " + tail };
  }

  /* ---------- navigation ---------- */

  function show(viewName) {
    $("view-venues").hidden = viewName !== "venues";
    $("view-route").hidden = viewName !== "route";
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) {
    var nav = e.target.closest("[data-nav]");
    if (nav) { e.preventDefault(); show(nav.getAttribute("data-nav")); }
  });

  /* ---------- stride selector ---------- */

  function buildStride() {
    var sel = $("stride-select");
    fillSelect(sel, STRIDE_PRESETS.map(function (p) { return { value: p.id, label: p.label }; }), state.strideId);
    sel.addEventListener("change", function () {
      state.strideId = sel.value;
      localStorage.setItem("approach.stride", sel.value);
      updateStrideNote();
      if (state.venueId) renderRoute();
    });
    updateStrideNote();
  }
  function updateStrideNote() { $("stride-note").textContent = stride().meters.toFixed(2) + " m per step"; }

  /* ---------- profile filter ---------- */

  var NUMBER_FIELDS = [["walktime-select", "maxWalkMinutes"], ["stairs-select", "maxStairs"], ["incline-select", "maxIncline"]];
  var CHECK_FIELDS = [
    ["need-rests", "needRests"], ["need-dropoff", "needCurbDropoff"], ["avoid-sun", "avoidFullSun"], ["need-icebox", "needIcebox"],
    ["seat-integrated", "seatingIntegratedOnly"], ["seat-sightline", "sightlineClearOnly"], ["seat-companion", "companionRequired"]
  ];

  /* state -> DOM and DOM -> state, so the reset handler can just repaint
     rather than duplicating every field read/write a second time. */
  function paintProfile() {
    ["indoor", "outdoor", "mixed"].forEach(function (k) { $("env-" + k).checked = state.profile.environments[k]; });
    $("size-select").value = state.profile.maxSize;
    NUMBER_FIELDS.forEach(function (f) { $(f[0]).value = state.profile[f[1]] == null ? "" : String(state.profile[f[1]]); });
    CHECK_FIELDS.forEach(function (f) { $(f[0]).checked = state.profile[f[1]]; });
  }
  function readProfile() {
    ["indoor", "outdoor", "mixed"].forEach(function (k) { state.profile.environments[k] = $("env-" + k).checked; });
    state.profile.maxSize = $("size-select").value;
    NUMBER_FIELDS.forEach(function (f) {
      var raw = $(f[0]).value;
      state.profile[f[1]] = raw === "" ? null : Number(raw);
    });
    CHECK_FIELDS.forEach(function (f) { state.profile[f[1]] = $(f[0]).checked; });
  }
  function buildProfile() {
    fillSelect($("size-select"), SIZE_ORDER.map(function (cat) { return { value: cat, label: "Up to " + SIZE_LABELS[cat] }; }), state.profile.maxSize);
    paintProfile();
    $("profile-panel").addEventListener("change", function () { readProfile(); saveProfile(); buildVenues(); });
    $("profile-reset").addEventListener("click", function () {
      localStorage.removeItem("approach.profile");
      state.profile = loadProfile();
      paintProfile();
      buildVenues();
    });
  }

  /* ---------- venue list ---------- */

  function iceboxBadge(v) {
    var box = iceboxStatus(v);
    var meta = ICEBOX_STATUS[box.status] || ICEBOX_STATUS.none;
    return '<span class="pill ' + meta.tone + '">' + meta.label + (box.units ? " · " + box.units : "") + '</span>';
  }

  function venueCard(entry) {
    var v = entry.v;
    var li = document.createElement("li");
    if (!entry.isMatch) li.className = "venue-mismatch";
    var btn = document.createElement("button");
    btn.className = "venue-card";
    btn.innerHTML =
      "<h3>" + v.name + "</h3>" +
      '<p class="sub">' + v.kind + " · " + v.city + "</p>" +
      '<p class="blurb">' + v.note + "</p>" +
      '<div class="card-badges">' +
        '<span class="pill ' + v.trust + '">' + trustLabel(v.trust) + "</span>" + iceboxBadge(v) +
        (entry.isMatch ? '<span class="profile-match yes">Matches your profile</span>'
          : '<span class="profile-match no">' + entry.reasons.join(" · ") + "</span>") +
      "</div>";
    btn.addEventListener("click", function () { openVenue(v.id); });
    li.appendChild(btn);
    return li;
  }

  function buildVenues() {
    var ul = $("venue-list");
    ul.innerHTML = "";
    var matches = [], others = [];
    VENUES.forEach(function (v) {
      var m = matchesProfile(v);
      (m.isMatch ? matches : others).push({ v: v, isMatch: m.isMatch, reasons: m.reasons });
    });
    if (!matches.length) {
      var none = document.createElement("li");
      none.innerHTML = '<div class="empty">No venue matches every filter yet. ' +
        "Loosen one below, or open a near miss to see exactly what stands in the way.</div>";
      ul.appendChild(none);
    }
    matches.forEach(function (e) { ul.appendChild(venueCard(e)); });
    if (others.length) {
      var head = document.createElement("li");
      head.className = "group-head";
      head.textContent = "Doesn't match your profile";
      ul.appendChild(head);
      others.forEach(function (e) { ul.appendChild(venueCard(e)); });
    }
    $("match-count").textContent = matches.length + " of " + VENUES.length + " venues match";
  }

  /* ---------- accessibility passport ---------- */

  function tag(text, kind) { return '<span class="tag' + (kind ? " " + kind : "") + '">' + text + "</span>"; }
  function passportItem(title, detail, tags, cls) {
    return '<div class="passport-item' + (cls ? " " + cls : "") + '">' +
      '<div class="passport-item-head"><span class="passport-name">' + title + "</span></div>" +
      (detail ? '<p class="passport-detail">' + detail + "</p>" : "") +
      (tags && tags.length ? '<div class="tag-row">' + tags.join("") + "</div>" : "") + "</div>";
  }
  function communityNotes(v, category) {
    var notes = (v.communityNotes && v.communityNotes[category]) || [];
    return notes.map(function (n) { return passportItem(escapeHtml(n.text), "", [tag("Community-added", "community")], "community"); }).join("");
  }
  function fill(id, rows, emptyMsg) { $(id).innerHTML = rows || '<div class="empty">' + emptyMsg + "</div>"; }

  /* One config per passport category drives a single generic renderer,
     instead of four near-identical render functions. */
  var PASSPORT = {
    parking: {
      id: "parking-list", empty: "No parking areas recorded yet.",
      row: function (o) {
        var t = walk(o.segments);
        var tags = [tag(o.kind)];
        if (originIsDropoff(o)) tags.push(tag("Drop-off to door", "rest"));
        tags.push(t.stairs === 0 ? tag("Step-free", "rest") : tag(t.stairs + " stairs", "stairs"));
        return passportItem(o.name, Math.round(t.meters) + " m to the doors", tags);
      }
    },
    elevator: {
      id: "elevator-list", empty: "No elevators reported. Assume this venue is not step-free.",
      row: function (e) { return passportItem(e.location, e.servesLevels, [e.public ? tag("Public", "rest") : tag("Staff-operated")]); }
    },
    restroom: {
      id: "restroom-list", empty: "No restrooms recorded yet.",
      row: function (r) {
        var tags = [r.accessibleStalls > 0
          ? tag(r.accessibleStalls + " accessible stall" + (r.accessibleStalls === 1 ? "" : "s"), "rest")
          : tag("No confirmed accessible stall", "stairs")];
        if (r.sharedQueue) tags.push(tag("Shared queue", "climb"));
        return passportItem(r.location, r.notes, tags);
      }
    },
    seating: {
      id: "seating-list", empty: "No seating areas recorded yet.",
      row: function (s) {
        var tags = [
          s.accessibleSeating === "integrated" ? tag("Integrated seating", "rest") : tag("Segregated platform", "climb"),
          s.sightline === "clear" ? tag("Clear sightline", "rest") : tag("Sightline can be obstructed", "stairs"),
          s.companionSeating ? tag("Companion seat available", "rest") : tag("No companion seat", "climb")
        ];
        return passportItem(s.name, s.relativeToStage, tags);
      }
    }
  };
  function renderPassport(category, v, items) {
    var cfg = PASSPORT[category];
    fill(cfg.id, items.map(cfg.row).join("") + communityNotes(v, category), cfg.empty);
  }

  function renderCooling(v) {
    var box = iceboxStatus(v);
    var meta = ICEBOX_STATUS[box.status] || ICEBOX_STATUS.none;
    var tone = meta.tone === "good" ? "good" : meta.tone === "alert" ? "alert" : "caution";
    var tags = [tag(meta.label, meta.tone === "good" ? "rest" : meta.tone === "alert" ? "stairs" : "climb")];
    if (box.units) tags.push(tag(box.units + " unit" + (box.units === 1 ? "" : "s"), "rest"));
    if (box.reservable) tags.push(tag("Reserve ahead", "rest")); else if (box.units) tags.push(tag("First come", "climb"));
    if (box.fitsRollator) tags.push(tag("Clips to a rollator", "rest")); else if (box.units) tags.push(tag("Tote only", "climb"));
    var detail = [];
    if (box.pickup) detail.push("Pick up at " + box.pickup + ".");
    if (box.deposit) detail.push(box.deposit + ".");
    if (box.notes) detail.push(box.notes);
    var rows = passportItem("ICEBOX cold storage", detail.join(" "), tags, "lead " + tone);
    rows += (v.cooling.spaces || []).map(function (s) {
      var t = [tag(s.kind, /air conditioned/i.test(s.kind) ? "rest" : "climb")];
      if (s.seats) t.push(tag(s.seats + " seats", "rest"));
      return passportItem(s.location, s.notes, t);
    }).join("");
    if (!(v.cooling.spaces || []).length) {
      rows += '<div class="empty">No cool-down space recorded. Nowhere indoors to bring your temperature back down.</div>';
    }
    fill("cooling-list", rows + communityNotes(v, "cooling"), "");
  }

  /* ---------- venue detail ---------- */

  function openVenue(id) {
    state.venueId = id;
    var v = venue();
    state.originId = v.origins[0].id;
    state.sectionId = v.sections[0].id;
    state.detours = [];
    state.crowdLevel = "typical";
    $("venue-name").textContent = v.name;
    $("venue-kind").textContent = v.kind;
    $("venue-city").textContent = v.city;
    $("venue-note").textContent = v.note;
    $("venue-trust").innerHTML =
      '<span class="pill ' + v.trust + '">' + trustLabel(v.trust) + "</span>" + iceboxBadge(v) +
      '<p class="meta">Surveyed ' + v.surveyed + "</p>";
    var envLabel = v.environment === "indoor" ? "Indoor" : v.environment === "outdoor" ? "Outdoor" : "Mixed indoor/outdoor";
    var facts = $("venue-facts");
    facts.innerHTML = "";
    v.facts.concat([
      ["Venue type", SIZE_LABELS[v.sizeCategory] + " · " + envLabel],
      ["Typical climate", v.climate.description]
    ]).forEach(function (f) {
      var d = document.createElement("div");
      d.innerHTML = "<dt>" + f[0] + "</dt><dd>" + f[1] + "</dd>";
      facts.appendChild(d);
    });
    renderCooling(v);
    renderPassport("parking", v, v.origins);
    renderPassport("elevator", v, v.elevators);
    renderPassport("restroom", v, v.restrooms);
    renderPassport("seating", v, v.sections);
    fillSelect($("origin-select"), v.origins.map(function (o) { return { value: o.id, label: o.name + " (" + o.kind + ")" }; }), state.originId);
    fillSelect($("section-select"), v.sections.map(function (s) { return { value: s.id, label: s.name + " — " + s.level }; }), state.sectionId);
    var dl = $("detour-list");
    dl.innerHTML = "";
    v.detours.forEach(function (d) {
      var label = document.createElement("label");
      label.className = "chk";
      label.innerHTML = '<input type="checkbox" value="' + d.id + '"> ' + d.name;
      dl.appendChild(label);
    });
    $("stub-msg").textContent = "";
    renderReports(v);
    renderRoute();
    show("route");
  }

  function fillSelect(sel, items, value) {
    var keep = sel.querySelector('option[value=""]');
    sel.innerHTML = "";
    if (keep) sel.appendChild(keep);
    items.forEach(function (i) {
      var o = document.createElement("option");
      o.value = i.value;
      o.textContent = i.label;
      sel.appendChild(o);
    });
    sel.value = value;
  }
  $("origin-select").addEventListener("change", function (e) { state.originId = e.target.value; renderRoute(); });
  $("section-select").addEventListener("change", function (e) { state.sectionId = e.target.value; renderRoute(); });
  $("detour-list").addEventListener("change", function () {
    state.detours = Array.prototype.slice.call(document.querySelectorAll("#detour-list input:checked")).map(function (i) { return i.value; });
    renderRoute();
  });

  /* ---------- crowdsourcing forms ---------- */

  var PASSPORT_RENDERERS = {
    cooling: renderCooling,
    parking: function (v) { renderPassport("parking", v, v.origins); },
    elevator: function (v) { renderPassport("elevator", v, v.elevators); },
    restroom: function (v) { renderPassport("restroom", v, v.restrooms); },
    seating: function (v) { renderPassport("seating", v, v.sections); }
  };

  $("passport-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = venue();
    if (!v) return;
    var category = $("passport-category").value;
    var field = $("passport-text");
    var text = field.value.trim();
    if (!text) return;
    v.communityNotes = v.communityNotes || {};
    v.communityNotes[category] = v.communityNotes[category] || [];
    v.communityNotes[category].push({ text: text });
    field.value = "";
    PASSPORT_RENDERERS[category](v);
    $("stub-msg").textContent = "Added to the " + category + " section above.";
  });

  $("report-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = venue();
    if (!v) return;
    var field = $("report-text");
    var text = field.value.trim();
    if (!text) return;
    v.reports.unshift({ date: new Date().toISOString().slice(0, 10), tag: $("report-tag").value, who: "You", text: text });
    field.value = "";
    renderReports(v);
    $("stub-msg").textContent = "Report added below. Thanks for confirming the route.";
  });

  /* ---------- route assembly ---------- */

  function assemble() {
    var v = venue();
    var origin = v.origins.filter(function (o) { return o.id === state.originId; })[0];
    var section = v.sections.filter(function (s) { return s.id === state.sectionId; })[0];
    var groups = [
      { title: "Getting in — from " + origin.name, legs: origin.segments },
      { title: "Inside — to " + section.name, legs: section.segments }
    ];
    state.detours.forEach(function (id) {
      var d = v.detours.filter(function (x) { return x.id === id; })[0];
      if (!d) return;
      groups.push({
        title: "Round trip — " + d.name,
        legs: [{ name: d.name + " and back", meters: d.meters * 2, stairs: d.stairs * 2, incline: d.incline,
          surface: "Round trip from your seat", rests: 0, note: d.note }]
      });
    });
    return groups;
  }

  function renderRoute() {
    var groups = assemble();
    var v = venue();
    var legs = [];
    groups.forEach(function (g) { legs = legs.concat(g.legs); });
    var t = walk(legs);
    $("totals").innerHTML =
      stat("Steps", steps(t.meters), "") +
      stat("Walk time", minutesFor(t.meters), "min") +
      stat("Distance", Math.round(t.meters), "m") +
      stat("Stairs", t.stairs, t.stairs === 1 ? "step" : "steps") +
      stat("Steepest grade", t.incline, "%") +
      stat("Places to rest", t.rests, "");
    renderExertion(t, v);
    renderFlags(t, v);
    renderLegs(groups);
  }

  function stat(k, v, u) {
    return '<div class="stat"><span class="k">' + k + '</span><span class="v">' + v + (u ? '<span class="u">' + u + "</span>" : "") + "</span></div>";
  }
  function flag(kind, title, body) {
    return '<div class="flag ' + kind + '"><span class="ftitle">' + title + '</span><span class="fbody">' + body + "</span></div>";
  }

  /* One entry per ICEBOX status, so the message for each is easy to scan
     and edit without threading a long if/else chain. */
  var ICEBOX_FLAG = {
    stocked: function (box) {
      return flag("good", "ICEBOX at " + box.pickup,
        box.units + " units" + (box.reservable ? ", reservable ahead of the show." : ", first come on the night."));
    },
    pilot: function (box) {
      return flag("caution", "ICEBOX pilot — " + box.units + " units only", "First come at " + box.pickup + ". Bring your own as a backup.");
    },
    proposed: function (box) {
      return flag("caution", "ICEBOX proposed for this venue", box.notes || "Identified as a strong candidate for a first pilot.");
    },
    byo: function () { return flag("caution", "No ICEBOX units here", "Staff will re-chill packs you bring, but there is nothing to check out."); },
    none: function () { return flag("alert", "No cooling program", "Nothing to check out and no confirmed policy on bringing your own cooler."); }
  };

  function renderFlags(t, v) {
    var out = [t.stairs === 0
      ? flag("good", "Step free", "No stairs anywhere on this route.")
      : flag("alert", t.stairs + " stairs on this route", "Check the segments below for which ones have a handrail or an elevator alternative.")];
    if (t.incline >= 6) out.push(flag("caution", "Sustained climb of " + t.incline + "%", "Steep enough to raise your body temperature and your heart rate."));
    if (t.longestDry >= 200) {
      out.push(flag("caution", "Longest stretch without a place to sit: " + Math.round(t.longestDry) + " m", "About " + steps(t.longestDry) + " steps with nowhere to stop."));
    }
    var box = iceboxStatus(v);
    out.push((ICEBOX_FLAG[box.status] || ICEBOX_FLAG.none)(box));
    $("flags").innerHTML = out.join("");
  }

  function renderExertion(t, v) {
    var ex = computeExertion(t.meters, t.incline, t.stairs, v, state.crowdLevel);
    var box = $("exertion");
    box.className = "exertion " + ex.tier;
    box.innerHTML =
      '<div class="exertion-head"><span class="exertion-tier">' + ex.tier + " exertion</span>" +
      '<label class="exertion-crowd">Expected crowd<select id="crowd-select"></select></label></div>' +
      '<p class="exertion-sentence">' + ex.sentence + "</p>";
    var sel = $("crowd-select");
    fillSelect(sel, CROWD_LEVELS.map(function (c) { return { value: c.id, label: c.label }; }), state.crowdLevel);
    sel.addEventListener("change", function () { state.crowdLevel = sel.value; renderRoute(); });
  }

  function renderLegs(groups) {
    var ol = $("route");
    ol.innerHTML = "";
    groups.forEach(function (g) {
      var head = document.createElement("li");
      head.className = "leg-group";
      head.textContent = g.title;
      ol.appendChild(head);
      g.legs.forEach(function (l) {
        var li = document.createElement("li");
        li.className = "leg" + (l.stairs > 0 ? " stairs" : l.incline >= 5 ? " climb" : "");
        var tags = [];
        if (l.stairs > 0) tags.push(tag(l.stairs + " stairs", "stairs"));
        if (l.incline >= 3) tags.push(tag(l.incline + "% grade", "climb"));
        if (l.rests > 0) tags.push(tag(l.rests + " place" + (l.rests > 1 ? "s" : "") + " to sit", "rest"));
        if (l.surface) tags.push(tag(l.surface));
        li.innerHTML =
          '<div class="leg-head"><span class="leg-name">' + l.name + '</span><span class="leg-count">' +
            steps(l.meters) + " steps · " + Math.round(l.meters) + " m · " + feet(l.meters) + " ft</span></div>" +
          '<div class="tag-row">' + tags.join("") + "</div>" + (l.note ? '<p class="leg-note">' + l.note + "</p>" : "");
        ol.appendChild(li);
      });
    });
  }

  /* ---------- reports ---------- */

  function renderReports(v) {
    var box = $("reports");
    if (!v.reports.length) {
      box.innerHTML = '<div class="empty">No reports yet. If you visit, you can be the first to confirm or correct these numbers.</div>';
      return;
    }
    box.innerHTML = v.reports.map(function (r) {
      return '<div class="report"><div class="report-meta"><span>' + escapeHtml(r.date) + "</span>" +
        tag(escapeHtml(r.tag)) + "<span>" + escapeHtml(r.who) + "</span></div><p>" + escapeHtml(r.text) + "</p></div>";
    }).join("");
  }

  /* ---------- init ---------- */

  buildStride();
  buildProfile();
  buildVenues();
  show("venues");
})();
