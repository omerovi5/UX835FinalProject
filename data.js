/* Sample + sourced data.
   Two venues are marked "(concept demo)" — invented, to show what a fully
   surveyed, ICEBOX-equipped venue looks like end to end.
   The rest are real venues. Their qualitative facts (elevators, drop-off
   locations, policies) are drawn from each venue's own published
   accessibility information — trust: "published". No venue publishes exact
   walking distances, so every meters/stairs figure below is Approach's own
   rough estimate, pending a real survey. See the disclaimer in index.html. */

const STRIDE_PRESETS = [
  { id: "slow", label: "Slower pace or using a cane", meters: 0.54 },
  { id: "rollator", label: "Using a rollator", meters: 0.58 },
  { id: "short", label: "Shorter stride", meters: 0.62 },
  { id: "average", label: "Average stride", meters: 0.71 },
  { id: "long", label: "Longer stride", meters: 0.79 }
];

const SIZE_ORDER = ["intimate", "theatre", "arena", "stadium"];

const SIZE_LABELS = {
  intimate: "Intimate venue",
  theatre: "Theatre-sized",
  arena: "Arena-sized",
  stadium: "Stadium-sized"
};

const CLIMATE_LABELS = {
  "air-conditioned": "indoors, air conditioned",
  "outdoor-shaded": "outdoors, mostly shaded",
  "outdoor-mixed": "outdoors, mixed sun and shade",
  "outdoor-full-sun": "in full outdoor sun"
};

const CROWD_LEVELS = [
  { id: "light", label: "Light — doors just opened", factor: 0 },
  { id: "typical", label: "Typical for this venue", factor: 1 },
  { id: "packed", label: "Sold out / packed concourse", factor: 2 }
];

/* ICEBOX: a loanable insulated case that clips to a rollator frame or
   carries as a shoulder tote. Holds phase-change packs cold for a full
   event with no power. Doesn't exist anywhere yet — "proposed" marks a
   venue identified as a strong first pilot site. */
const ICEBOX_STATUS = {
  stocked:  { label: "ICEBOX on site",     tone: "good" },
  pilot:    { label: "ICEBOX pilot",       tone: "caution" },
  proposed: { label: "ICEBOX proposed",    tone: "caution" },
  byo:      { label: "Bring your own",     tone: "caution" },
  none:     { label: "No cooling program", tone: "alert" }
};

const VENUES = [
  /* ---------------- concept demo (invented, not real venues) ---------------- */
  {
    id: "trumbull",
    name: "Trumbull Hall (concept demo)",
    city: "Detroit, MI",
    kind: "Concert hall",
    trust: "verified",
    surveyed: "July 3, 2026",
    note: "Invented for demonstration — shows what a fully surveyed, ICEBOX-equipped venue looks like end to end.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned lobby and house, held steady through the show.", exertionBaseline: "low" },
    cooling: {
      icebox: { status: "stocked", units: 5, pickup: "Coat check, main lobby", reservable: true, fitsRollator: true,
        deposit: "None — same counter as coat check.", notes: "Handed over at coat check, so picking one up doesn't read as a medical request." },
      spaces: [{ location: "Mezzanine lounge", kind: "Air conditioned room", seats: 20, notes: "Open before, during and after the show. Show audio piped in." }]
    },
    elevators: [{ location: "Main lobby, house left", servesLevels: "Lobby to mezzanine and balcony", public: true }],
    restrooms: [{ location: "Main lobby", accessibleStalls: 3, sharedQueue: false, notes: "Separate queue for the accessible stalls." }],
    facts: [["Accessible drop-off", "Covered portico at the doors, 12 m to the lobby"]],
    origins: [
      { id: "portico", name: "Portico drop-off", kind: "Curbside",
        segments: [{ name: "Curb to lobby doors", meters: 12, stairs: 0, incline: 0, surface: "Level, covered", rests: 2, note: "Covered the whole way." }] }
    ],
    sections: [
      { id: "orch-aisle", name: "Orchestra, Row K (aisle)", level: "Orchestra", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "House-left aisle, roughly 18 m from the stage.",
        segments: [
          { name: "Lobby to house doors", meters: 34, stairs: 0, incline: 0, surface: "Level, carpeted", rests: 4, note: "" },
          { name: "House door to Row K", meters: 20, stairs: 0, incline: 3, surface: "Ramped aisle", rests: 0, note: "House-left aisle is ramped end to end." }
        ] }
    ],
    detours: [
      { id: "cool", name: "Mezzanine lounge", meters: 55, stairs: 0, incline: 0, note: "Air conditioned, 20 seats." },
      { id: "coat", name: "Coat check", meters: 40, stairs: 0, incline: 0, note: "ICEBOX pickup and pack swaps." }
    ],
    reports: [{ date: "2026-07-30", tag: "good", who: "Community", text: "Dropped at the portico, ramped aisle to the seat. First show in years I wasn't overheated before it started." }]
  },
  {
    id: "lantern",
    name: "The Lantern Room (concept demo)",
    city: "Ferndale, MI",
    kind: "Club · 600 standing",
    trust: "community",
    surveyed: "April 18, 2026",
    note: "Invented for demonstration — shows a crowd-corrected small club with no ICEBOX program.",
    environment: "indoor",
    sizeCategory: "intimate",
    climate: { type: "air-conditioned", description: "Air conditioned, but warms once the floor fills. Hottest near the stage.", exertionBaseline: "low" },
    cooling: {
      icebox: { status: "byo", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "",
        notes: "No units on site. Staff will hold and re-chill your own packs behind the bar if you ask." },
      spaces: [{ location: "Back patio", kind: "Shaded outdoor", seats: 10, notes: "Re-entry allowed with a hand stamp." }]
    },
    elevators: [],
    restrooms: [{ location: "Ground floor, back of house", accessibleStalls: 1, sharedQueue: true, notes: "Single accessible stall shared by the whole room." }],
    facts: [["Accessible drop-off", "One car length from the doors"], ["Seated tickets", "12 reserved seats sold separately"]],
    origins: [
      { id: "curb", name: "Curbside drop-off", kind: "Curbside",
        segments: [{ name: "Curb to entrance", meters: 18, stairs: 0, incline: 0, surface: "Level, one wide door", rests: 0, note: "No canopy." }] }
    ],
    sections: [
      { id: "reserved", name: "Reserved seating, ground floor", level: "Floor", accessibleSeating: "integrated", sightline: "obstructed", companionSeating: true,
        relativeToStage: "Twelve seats along the house-right wall, roughly 12 m from the stage.",
        segments: [{ name: "Entrance to reserved seats", meters: 36, stairs: 0, incline: 0, surface: "Level, concrete", rests: 0, note: "Sightlines go when the room stands." }] }
    ],
    detours: [{ id: "patio", name: "Back patio", meters: 45, stairs: 0, incline: 0, note: "Shaded, 10 seats, re-entry with a hand stamp." }],
    reports: [{ date: "2026-05-11", tag: "good", who: "Community", text: "Bar staff kept my cooling packs in the ice well all night and handed them back between sets without being asked." }]
  },

  /* ---------------- Detroit ---------------- */
  {
    id: "fox-theatre",
    name: "The Fox Theatre",
    city: "Detroit, MI",
    kind: "Historic theatre",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Wheelchairs are for transport only — bring your own for use during the show, or ask to store one and transfer into a seat.",
    environment: "indoor",
    sizeCategory: "arena",
    climate: { type: "air-conditioned", description: "Air conditioned. Restored 1928 movie palace — expect a busy lobby before doors.", exertionBaseline: "low" },
    cooling: {
      icebox: { status: "proposed", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "",
        notes: "Proposed pilot — pairs naturally with the venue's existing KultureCity sensory-bag program." },
      spaces: []
    },
    elevators: [{ location: "Lobby, right of the grand staircase", servesLevels: "Lobby to mezzanine and gallery", public: true }],
    restrooms: [{ location: "Lower level lounge (main floor)", accessibleStalls: 1, sharedQueue: true, notes: "Separate rooms on the left and right for mezzanine and gallery guests." }],
    facts: [
      ["Accessible drop-off", "Woodward Ave at W Columbia St; select events add a Montcalm St entrance"],
      ["Sensory support", "Sensory bags with noise-cancelling headphones and fidget tools, free to any guest — KultureCity certified"]
    ],
    origins: [
      { id: "dropoff", name: "Woodward / Columbia drop-off", kind: "Curbside",
        segments: [{ name: "Curb to lobby doors", meters: 30, stairs: 0, incline: 0, surface: "Level sidewalk", rests: 1, note: "Estimated — not yet surveyed." }] }
    ],
    sections: [
      { id: "orch", name: "Orchestra, wheelchair transfer seating", level: "Main floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Main floor, roughly 25 m from the stage.",
        segments: [{ name: "Lobby to orchestra seating", meters: 40, stairs: 0, incline: 0, surface: "Level, carpeted", rests: 2, note: "Estimated." }] },
      { id: "mezz", name: "Mezzanine", level: "Mezzanine", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Mezzanine level, reached by elevator.",
        segments: [{ name: "Lobby elevator to mezzanine", meters: 25, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    detours: [
      { id: "restroom", name: "Nearest restroom", meters: 50, stairs: 0, incline: 0, note: "Main-floor lounge." },
      { id: "guest", name: "Guest services", meters: 70, stairs: 0, incline: 0, note: "Sensory bags and wheelchair assistance." }
    ],
    reports: []
  },
  {
    id: "detroit-opera",
    name: "Detroit Opera House",
    city: "Detroit, MI",
    kind: "Opera house",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Accessible seating is sold at every price level on the orchestra floor, but only by phone through the box office.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned throughout.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Smith Lobby, Madison St side", servesLevels: "Ground floor to upper floors", public: true }],
    restrooms: [{ location: "Broadway St side, ground floor", accessibleStalls: 1, sharedQueue: false, notes: "All third-floor restrooms are also wheelchair accessible." }],
    facts: [["Accessible drop-off", "Madison St entrance, closest to the elevators — a companion can park while you're dropped at the door"]],
    origins: [
      { id: "madison", name: "Madison St drop-off", kind: "Curbside",
        segments: [{ name: "Curb to Smith Lobby", meters: 20, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    sections: [
      { id: "orch", name: "Orchestra level, accessible seating", level: "Orchestra", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Available in every price range on the orchestra floor.",
        segments: [{ name: "Lobby to orchestra seating", meters: 35, stairs: 0, incline: 0, surface: "Level, carpeted", rests: 2, note: "Estimated." }] }
    ],
    detours: [{ id: "guest", name: "Guest services", meters: 60, stairs: 0, incline: 0, note: "Vincent and Broadway lobbies." }],
    reports: []
  },
  {
    id: "music-hall",
    name: "Music Hall Center",
    city: "Detroit, MI",
    kind: "Concert hall",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Small enough that the whole accessible path — entrance, elevator, restroom — sits at one corner of the building.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "East corner, ground level", servesLevels: "Ground floor", public: true }],
    restrooms: [{ location: "East corner, ground level", accessibleStalls: 1, sharedQueue: false, notes: "" }],
    facts: [["Accommodation contact", "Named accessibility staff contact for program-related requests, plus a box office line for seating"]],
    origins: [
      { id: "front", name: "Front doors", kind: "Curbside",
        segments: [{ name: "Adjacent lot to front doors", meters: 35, stairs: 0, incline: 0, surface: "Level", rests: 0, note: "Estimated. West stage door is a second step-free option." }] }
    ],
    sections: [
      { id: "main", name: "Main floor, accessible area", level: "Main floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Ground level, no stairs from the accessible entrance.",
        segments: [{ name: "Entrance to seating", meters: 30, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    detours: [{ id: "restroom", name: "Nearest restroom", meters: 25, stairs: 0, incline: 0, note: "Same corner as the elevator." }],
    reports: []
  },
  {
    id: "orchestra-hall",
    name: "Orchestra Hall (DSO)",
    city: "Detroit, MI",
    kind: "Concert hall",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "The clearest published stair counts of any venue in the region — right down to which specific doorway has which step.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned since a 2002 renovation that also added the building's elevators.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Atrium, left-hand side", servesLevels: "Atrium levels 1–4 to Box Level and Mid-Balcony", public: true }],
    restrooms: [{ location: "Atrium levels 1–4", accessibleStalls: 1, sharedQueue: false, notes: "Box Level restrooms have a step and are not wheelchair accessible — use the Atrium Level 2 restroom instead." }],
    facts: [["Accommodation requests", "Submit at least two weeks ahead via the venue's accommodation form"]],
    origins: [
      { id: "oval", name: "Oval Lobby entrance", kind: "Curbside",
        segments: [{ name: "Entrance to Oval Lobby", meters: 25, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    sections: [
      { id: "main", name: "Main Floor", level: "Main Floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Entered from the Oval Lobby.",
        segments: [{ name: "Atrium Level 1 to Main Floor", meters: 15, stairs: 3, incline: 5, surface: "3 steps up", rests: 0, note: "Published by the venue." }] },
      { id: "midbalc", name: "Mid-Balcony, accessible seating", level: "Mid-Balcony", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Reached from Atrium Level 3, step-free.",
        segments: [{ name: "Elevator to Atrium Level 3", meters: 20, stairs: 0, incline: 0, surface: "Level, via elevator", rests: 1, note: "Published by the venue." }] }
    ],
    detours: [{ id: "restroom", name: "Nearest accessible restroom", meters: 45, stairs: 0, incline: 0, note: "Atrium Level 2 — not the Box Level restroom." }],
    reports: []
  },
  {
    id: "st-andrews",
    name: "St. Andrew's Hall",
    city: "Detroit, MI",
    kind: "Rock club",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "No elevators anywhere in the building. The ADA section is on the right side of the main floor — that's the only accessible option.",
    environment: "indoor",
    sizeCategory: "intimate",
    climate: { type: "air-conditioned", description: "Air conditioned, runs warm on a packed floor.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [],
    restrooms: [],
    facts: [["Parking", "All independently owned lots on the four sides of the building — no dedicated accessible lot"]],
    origins: [
      { id: "street", name: "Street parking", kind: "Surface lot",
        segments: [{ name: "Nearest lot to entrance", meters: 45, stairs: 0, incline: 0, surface: "City sidewalk", rests: 0, note: "Estimated." }] }
    ],
    sections: [
      { id: "ada", name: "ADA section, main floor", level: "Main floor", accessibleSeating: "integrated", sightline: "obstructed", companionSeating: false,
        relativeToStage: "Right side of the main floor.",
        segments: [{ name: "Entrance to ADA section", meters: 20, stairs: 0, incline: 0, surface: "Level", rests: 0, note: "Estimated." }] }
    ],
    detours: [],
    reports: []
  },
  {
    id: "pine-knob",
    name: "Pine Knob Music Theatre",
    city: "Clarkston, MI",
    kind: "Outdoor amphitheatre",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "The accessible seating is the one part of the pavilion sun still reaches — the roof doesn't fully cover it.",
    environment: "outdoor",
    sizeCategory: "arena",
    climate: { type: "outdoor-mixed", description: "Covered pavilion, but the accessible rows sit at the rear where sun still gets in.", exertionBaseline: "medium" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [],
    restrooms: [],
    facts: [["Paid close parking", "Premier Parking can be bought up to 4pm on show day for a shorter walk"]],
    origins: [
      { id: "allyeast", name: "Ally East accessible parking", kind: "Surface lot",
        segments: [{ name: "Lot to Ally East entrance", meters: 90, stairs: 0, incline: 3, surface: "Paved, near light poles 1A/1B", rests: 0, note: "Estimated. Wheelchair escort available at this entrance." }] }
    ],
    sections: [
      { id: "da", name: "Accessible seating, \"DA\" sections", level: "Rear of pavilion", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Between the main bowl and the lawn — a view comparable to the front of the lawn.",
        segments: [{ name: "Entrance to DA section", meters: 60, stairs: 0, incline: 2, surface: "Paved, under roof but sun still reaches in", rests: 1, note: "Estimated." }] }
    ],
    detours: [],
    reports: []
  },

  /* ---------------- Ann Arbor ---------------- */
  {
    id: "the-ark",
    name: "The Ark",
    city: "Ann Arbor, MI",
    kind: "Folk & listening room",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "The strongest access policy of any venue in the region, and it's a 400-seat folk club, not a big arena.",
    environment: "indoor",
    sizeCategory: "intimate",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: {
      icebox: { status: "proposed", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "",
        notes: "Proposed pilot — a natural extension of the venue's existing early-entry policy." },
      spaces: []
    },
    elevators: [{ location: "Behind the box office", servesLevels: "Ground floor to 2nd-floor listening room", public: true }],
    restrooms: [],
    facts: [
      ["Early entry", "Any patron with a disability, or who needs extra time, may arrive 15 minutes before doors and ring the bell"],
      ["Ticket advice", "General admission is recommended for guests with special seating needs"]
    ],
    origins: [
      { id: "smain", name: "S Main St entrance", kind: "Curbside",
        segments: [{ name: "Sidewalk to main entrance", meters: 15, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    sections: [
      { id: "reserved", name: "Reserved accessible section", level: "Listening room", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Near the accessible entrance to the listening room, held for every show.",
        segments: [{ name: "Entrance to reserved section", meters: 25, stairs: 0, incline: 0, surface: "Level, via elevator", rests: 1, note: "Estimated." }] }
    ],
    detours: [],
    reports: []
  },
  {
    id: "michigan-theater",
    name: "Michigan Theater",
    city: "Ann Arbor, MI",
    kind: "Historic theatre",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "No elevator or escalator to the balcony — a 1928 building. The venue's own advice is to book the main floor.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [],
    restrooms: [],
    facts: [["Drop-off", "Left of the main entrance on Liberty St, lined up with a crosswalk ramp so you avoid stepping onto a curb"]],
    origins: [
      { id: "liberty", name: "Liberty St drop-off", kind: "Curbside",
        segments: [{ name: "Crosswalk ramp to entrance", meters: 15, stairs: 0, incline: 0, surface: "Level, ramped", rests: 0, note: "Estimated." }] }
    ],
    sections: [
      { id: "main", name: "Main floor", level: "Main floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "The venue directs accessible-seating requests to the main floor — the balcony has no elevator.",
        segments: [{ name: "Entrance to main floor seating", meters: 30, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    detours: [],
    reports: []
  },
  {
    id: "hill-auditorium",
    name: "Hill Auditorium",
    city: "Ann Arbor, MI",
    kind: "Concert hall · University of Michigan",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Two elevators reach the balcony level — but the balcony seating itself still needs stairs from there.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned since an 18-month renovation completed in 2004.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Either side of the lobby", servesLevels: "Lobby to mezzanine, balcony, and lower lobby", public: true }],
    restrooms: [],
    facts: [["Ticket pickup", "South Thayer St entrance, open 60 minutes before performances"]],
    origins: [
      { id: "thayer", name: "South Thayer St entrance", kind: "Curbside",
        segments: [{ name: "Drop-off near the auditorium", meters: 25, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    sections: [
      { id: "mezz", name: "Mezzanine, accessible seating", level: "Mezzanine", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Reached by elevator, step-free.",
        segments: [{ name: "Lobby elevator to mezzanine", meters: 20, stairs: 0, incline: 0, surface: "Level, via elevator", rests: 0, note: "Estimated." }] },
      { id: "balc", name: "Balcony", level: "Balcony", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Elevator reaches the balcony level, but stairs remain to the seating itself.",
        segments: [{ name: "Elevator to balcony level", meters: 20, stairs: 0, incline: 0, surface: "Level, via elevator", rests: 0, note: "" },
                    { name: "Balcony level to seating", meters: 15, stairs: 12, incline: 8, surface: "Stepped aisle", rests: 0, note: "Estimated stair count." }] }
    ],
    detours: [],
    reports: []
  },

  /* ---------------- Grand Rapids ---------------- */
  {
    id: "glc-live",
    name: "GLC Live at 20 Monroe",
    city: "Grand Rapids, MI",
    kind: "Music hall",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Both levels are accessible except the theatre-style mezzanine sections — ADA seats are filterable and purchasable online.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Main lobby", servesLevels: "Main floor to mezzanine", public: true }],
    restrooms: [{ location: "Both floors", accessibleStalls: 1, sharedQueue: true, notes: "Described by the venue as fully accessible on both levels." }],
    facts: [
      ["Booking ADA seats", "Filter by the ADA icon at checkout online; up to one companion seat"],
      ["Sensory kit", "Verbal cue cards, strobe-cancelling glasses, wiggle seats, and lap pads, available on request"]
    ],
    origins: [
      { id: "street", name: "Nearby city garage", kind: "Structured parking",
        segments: [{ name: "Garage to entrance", meters: 90, stairs: 0, incline: 0, surface: "City sidewalk", rests: 1, note: "Estimated. No dedicated venue lot." }] }
    ],
    sections: [
      { id: "main", name: "Main floor, reserved area", level: "Main floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Step-free from the main entrance.",
        segments: [{ name: "Entrance to main floor seating", meters: 30, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated. Mezzanine's theatre-style sections are not wheelchair accessible — ask for the accessible area." }] }
    ],
    detours: [],
    reports: []
  },
  {
    id: "van-andel",
    name: "Van Andel Arena",
    city: "Grand Rapids, MI",
    kind: "Arena · 12,000+ seats",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "West Michigan's largest venue — full ADA accommodations plus complimentary sensory items, with adult changing stations in progress.",
    environment: "indoor",
    sizeCategory: "arena",
    climate: { type: "air-conditioned", description: "Air conditioned throughout.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Main concourse", servesLevels: "Concourse to bowl levels", public: true }],
    restrooms: [],
    facts: [["Sensory items", "Complimentary wiggle seats, lap pads, noise-cancelling headphones, and fidget toys"]],
    origins: [
      { id: "main", name: "Main accessible entrance", kind: "Curbside",
        segments: [{ name: "Drop-off to entrance", meters: 45, stairs: 0, incline: 0, surface: "Level", rests: 1, note: "Estimated." }] }
    ],
    sections: [
      { id: "lower", name: "Lower bowl, accessible platform", level: "Lower bowl", accessibleSeating: "segregated-platform", sightline: "clear", companionSeating: true,
        relativeToStage: "Raised platform, lower bowl.",
        segments: [{ name: "Concourse to platform", meters: 120, stairs: 0, incline: 0, surface: "Level", rests: 2, note: "Estimated." }] }
    ],
    detours: [],
    reports: []
  },

  /* ---------------- Chicago ---------------- */
  {
    id: "thalia-hall",
    name: "Thalia Hall",
    city: "Chicago, IL",
    kind: "Historic theatre",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "The main theater is one flight up and the balcony two more — a small staff-operated elevator reaches both if you ask.",
    environment: "indoor",
    sizeCategory: "intimate",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Inside Dusek's (street-level restaurant)", servesLevels: "Street level to both theater floors and the basement bar", public: false }],
    restrooms: [{ location: "Main floor and balcony level", accessibleStalls: 1, sharedQueue: true, notes: "All-gender, multi-occupancy on both levels." }],
    facts: [["Street entrance", "Level entry via Allport St doors or through Dusek's restaurant at 18th & Allport"]],
    origins: [
      { id: "allport", name: "Allport St / Dusek's entrance", kind: "Curbside",
        segments: [{ name: "Street to Dusek's elevator", meters: 10, stairs: 0, incline: 0, surface: "Level", rests: 0, note: "Estimated. Ask staff for the elevator." }] }
    ],
    sections: [
      { id: "main-theater", name: "Main Floor Theater", level: "2nd floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Reached via two flat aisles once on the floor.",
        segments: [{ name: "Elevator to Main Floor Theater", meters: 15, stairs: 0, incline: 0, surface: "Small elevator, staff-operated", rests: 0, note: "Stairs-only alternative: 2 flights." }] },
      { id: "balcony", name: "Balcony Theater", level: "3rd floor", accessibleSeating: "integrated", sightline: "clear", companionSeating: false,
        relativeToStage: "One floor above the Main Floor Theater.",
        segments: [{ name: "Elevator to Balcony Theater", meters: 15, stairs: 0, incline: 0, surface: "Small elevator, staff-operated", rests: 0, note: "Stairs-only alternative: 3 flights." }] }
    ],
    detours: [],
    reports: []
  },
  {
    id: "auditorium-theatre",
    name: "Auditorium Theatre",
    city: "Chicago, IL",
    kind: "Theatre · 3,900 seats",
    trust: "published",
    surveyed: "Not yet surveyed",
    note: "Fully accessible with multiple elevators — but the venue itself warns they're slow and small. Budget extra time.",
    environment: "indoor",
    sizeCategory: "theatre",
    climate: { type: "air-conditioned", description: "Air conditioned.", exertionBaseline: "low" },
    cooling: { icebox: { status: "none", units: 0, pickup: "", reservable: false, fitsRollator: false, deposit: "", notes: "" }, spaces: [] },
    elevators: [{ location: "Multiple, across 10 floors", servesLevels: "All seating levels", public: true }],
    restrooms: [],
    facts: [["Transit", "5-minute walk from the Harold Washington (Loop) or Jackson (Red/Blue) stops"]],
    origins: [
      { id: "entrance", name: "Main entrance", kind: "Curbside",
        segments: [{ name: "Sidewalk to entrance", meters: 20, stairs: 0, incline: 0, surface: "Level", rests: 0, note: "Estimated." }] }
    ],
    sections: [
      { id: "access", name: "Accessible seating", level: "Varies", accessibleSeating: "integrated", sightline: "clear", companionSeating: true,
        relativeToStage: "Available across multiple levels via elevator.",
        segments: [{ name: "Entrance to seating, via elevator", meters: 60, stairs: 0, incline: 0, surface: "Elevators are slow and small — allow extra time", rests: 1, note: "Published by the venue." }] }
    ],
    detours: [],
    reports: []
  }
];
