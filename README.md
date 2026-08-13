# Approach

**Know the walk before you go.**

Approach is a working prototype of a venue access tool. It answers one question that no ticketing site, venue page, or map currently answers: *how far is it from where I arrive to where I sit, and what is in the way?*

It reports step counts, walking distance, stair counts, grades, and rest points for the exact path from a specific parking area or drop-off to a specific seat — then rates the physical cost of that path and flags what a person needs to plan around.

---

## Why this exists

This prototype was built for an inclusive design project centred on a single question: what is the live concert experience actually like for someone whose body doesn't match the assumptions venues are built on?

The research participant, a 55-year-old user researcher in Michigan, described the failure clearly. Once she reaches her seat, she's fine. Everything upstream is what keeps her home — an unknown walking distance, unexpected stairs, and the exertion of both, which triggers symptoms before the show has started. At her most recent concert this happened in December, indoors, wearing a light jacket. The heat came from the walking, not the weather.

That produced the causal chain the tool is designed to break:

> unknown route → unplanned walking and stairs → overheating and stress → symptom flare → *"how do I get through this"* instead of *"how do I enjoy this"*

Her own words for what would fix it: venue-published information on walking distances, barriers, and steps, so people wouldn't have to guess — and a locator for the shortest route so no time or energy is wasted. She raised that ask three separate times, unprompted, across a one-hour interview.

Approach is that ask, built.

---

## Running it

No build step, no dependencies, no server required.

```
open index.html
```

Any modern browser works. The app runs entirely client-side and stores nothing but two preference keys in `localStorage` (`approach.stride`, `approach.profile`).

---

## Files

| File | What it holds |
|---|---|
| `index.html` | Structure for both views — venue list and route planner |
| `styles.css` | Full visual system. One `--accent` custom property drives every colour-coded component |
| `app.js` | All logic: filtering, route assembly, exertion scoring, rendering |
| `data.js` | Venue data. This is the only file to edit when adding venues |
| `icebox-icon.svg` | Low-fi line icon of the ICEBOX rollator concept — not wired into the app |

---

## How it works

### Two views

**Venue list.** Every venue, sorted into matches and non-matches against a saved personal profile. Non-matching venues stay visible and state exactly what disqualified them — a near miss is useful information, not noise.

**Route planner.** Pick where you're arriving from and which seat you're going to. The tool assembles the route segment by segment and totals it.

### The profile

Filters are constraints, not preferences: environment, maximum venue size, longest walk, stair tolerance including step-free-only, steepest acceptable grade, step-free drop-off required, rest points required, no full-sun approach, ICEBOX availability, and three seating requirements (integrated seating, clear sightline, companion seat).

Matching evaluates every origin-to-seat pairing and requires **one real route** to satisfy every filter at once. A venue can't pass by having its shortest walk on one route and its only step-free path on another — that's the failure mode that makes existing accessibility pages misleading.

The profile persists between sessions. It's the part of the tool that stops being a lookup and starts being yours.

### Step counts

Distances are stored in metres. Steps are derived from a selectable stride length, because a step count computed for an average gait is worthless to someone using a cane or a rollator. Presets run from 0.54 m (slower pace or cane) to 0.79 m (longer stride).

### Exertion rating

Each route gets a low / moderate / high rating combining walking time, sustained grade, stair count, the venue's climate baseline, and expected crowd density. It resolves to a plain sentence rather than a number — a score alone doesn't tell anyone what to do.

The rating deliberately does **not** improve when cooling is available on site. The walk is the same length either way. Cooling is reported as a separate mitigation.

### The route strip

The signature element: a vertical line down the left of the route where the line itself encodes the terrain. Solid for level ground, tight dashes for stairs, long dashes for a sustained climb, colour-coded to match. You can read the difficulty of a route before reading a single word of it.

### Accessibility passport

Per venue: cooling and ICEBOX, parking and drop-off, elevators, restrooms with accessible-stall counts, and seating with integration, sightline, and companion-seat status. Anyone can add to it from the venue page.

### ICEBOX

ICEBOX is a loanable insulated case that clips to a rollator frame or carries as a shoulder tote. It holds phase-change packs cold for a full event with no power and no charging, so a spent pack can be swapped rather than endured — the gap in every existing cooling product, all of which are a finite charge that runs out mid-show.

It's modelled as a venue amenity rather than a product someone buys, checked out the way venues already check out wheelchairs and assisted listening devices. That framing matters: it removes both the cost barrier and the identity barrier of owning visibly medical equipment. At one venue in the sample data it's handed over at coat check specifically so collecting one doesn't read as a medical request.

Five states are modelled — stocked, pilot, proposed, bring-your-own, and no program — so the absence of cooling reads as a finding rather than a blank field. "Proposed" is distinct from "pilot": it marks a real venue identified as a strong first site, not a program that's actually running yet. Nobody has ICEBOX today, so every real venue in the sample data is "no program" except two flagged "proposed" — chosen because each already runs an accommodation ICEBOX would extend rather than compete with.

### Community reports

Surveyed data goes stale: elevators break, routes get rerouted, distances turn out to be wrong. Reports are dated, tagged, and attributed, and venues carry a trust level, displayed everywhere the venue appears: **verified** (Approach measured it directly), **venue-published** (drawn from the venue's own accessibility page — the tier every real venue in this build carries), **community confirmed** (crowd-corrected), or **unverified**. The prototype accepts submissions to in-memory state; a real version would write to a server.

---

## Adding a venue

Add an object to the `VENUES` array in `data.js`. The shape:

```js
{
  id, name, city, kind,
  trust: "verified" | "published" | "community" | "unverified",
  surveyed: "June 14, 2026",
  note: "One line on the venue's defining access characteristic",
  environment: "indoor" | "outdoor" | "mixed",
  sizeCategory: "intimate" | "theatre" | "arena" | "stadium",
  climate: { type, description, exertionBaseline },
  cooling: { icebox: { status, units, pickup, reservable, fitsRollator, deposit, notes },
             spaces: [ { location, kind, seats, notes } ] },
  elevators: [], restrooms: [], facts: [],
  origins:  [ { id, name, kind, segments: [] } ],   // parking areas, drop-offs, transit
  sections: [ { id, name, level, accessibleSeating, sightline,
                companionSeating, relativeToStage, segments: [] } ],
  detours:  [ { id, name, meters, stairs, incline, note } ],
  reports:  []
}
```

A segment is one leg of a walk:

```js
{ name, meters, stairs, incline, surface, rests, note }
```

`rests` is the number of places to sit along that leg. It drives the "longest stretch with nowhere to stop" calculation, which turned out to matter as much as total distance.

---

## How the real version would be built

Every component below already ships somewhere. None of it needs inventing.

**Route measurement.** Venues hold CAD and BIM floorplans and ADA compliance surveys. Distances, stair counts, and grades are computable from those, verified once on foot with a measuring wheel.

**Visual capture.** Matterport-style 3D scanning is standard in real estate and already used by some arenas for seat-view previews. Same equipment, new data layer.

**Indoor wayfinding.** BLE beacon and UWB positioning is deployed in airports and several major arenas. GoodMaps and Evelity ship turn-by-turn indoor navigation with route preferences for elevator-only paths. The work is re-weighting an existing routing engine from *fastest* to *fewest stairs, shortest walk, most places to rest*.

**Ticketing integration.** Seat maps already know which seats are on an aisle and which are accessible. Surfacing distance and stair count at the point of seat selection is an API problem, not a research problem.

**ICEBOX.** Vacuum-insulated case, phase-change packs activating around 15–18 °C rather than freezing — the same materials already used in industrial cooling workwear. Passive, so no battery, no charging, and no failure mode. Venues need a chest freezer and a checkout desk, both of which they have.

The pitch to a venue operator is that four systems they already own don't talk to each other.

---

## Design

Archivo for text, IBM Plex Mono for every label, count, and measurement — the numbers are the product, so they're set in the face that makes them legible as data. Ink and paper neutrals with a single signal accent; four semantic colours for easy, caution, alert, and community-sourced information. Every colour-coded component reads off one `--accent` custom property per component, so the whole palette is a `:root` edit — this build still ships the original blue signal while three MSU-aligned options (built from the university's official Spartan Green family) are under review.

Built to a quality floor: skip link, visible keyboard focus, semantic fieldsets and labels, responsive to 380 px, reduced motion respected.

---

## Limitations

**Two of fifteen venues are invented, marked "(concept demo)."** They exist to show the end state — a venue Approach has actually surveyed, with ICEBOX stocked and working.

**The other thirteen are real, named venues across Detroit, Ann Arbor, Grand Rapids, and Chicago.** Their elevators, drop-off locations, seating policies, and accommodations are drawn from each venue's own published accessibility page — that's what "venue-published" trust means. But no venue publishes an exact walking distance or step count between two arbitrary points, so every metre, step, and stair figure attached to a real venue in `data.js` is Approach's own rough estimate, clearly separated from the sourced facts around it. (The one exception: the Detroit Symphony's Orchestra Hall publishes exact stair counts — 3 up, 10 down — and those are used as-is.) Nothing here should be used to plan a real trip, and the interface says so in two places.

Community submissions live in memory and disappear on reload. The map view, real positioning, and any server component are out of scope for this prototype.

---

## Open questions

Two things worth resolving with the research participant before this goes further.

**Does quantifying help or hurt?** The information is what she asked for. But she also described adopting mobility aids as *"I can't believe I have to do this"* — admitting progression. A tool that puts a number on how far she can walk may land differently than a tool that just tells her about the building.

**Universal feature or accessibility mode?** She noted that accessible seating already sets her apart. Walking distance and stair counts are useful to plenty of people — parents with strollers, anyone in bad shoes, anyone arriving late. Making this a default feature rather than a disability feature may be the difference between something she'd use and something she'd resent.

---

Prototype by Haris Omerovic. Built with, and for, a named collaborator whose interview shaped every decision in it.
