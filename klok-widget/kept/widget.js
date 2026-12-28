// Zonneklok: 24 stralen zijn de 24 uren van de dag. Middag staat boven, middernacht onder.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const HOUR = 3600000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const P = (light, dark) => ({ light, dark });

const ZONES = { "Hier": null, "New York": "America/New_York", "Los Angeles": "America/Los_Angeles", "Londen": "Europe/London", "Brussel": "Europe/Brussels", "Dubai": "Asia/Dubai", "Bangkok": "Asia/Bangkok", "Tokio": "Asia/Tokyo", "Sydney": "Australia/Sydney" };
const WORLD = ["New York", "Londen", "Tokio"];
// Vier dagdelen van 6 uur, elk met een eigen grond en accent
const PARTS = [
  { name: "Nacht", hours: "0–6", icon: "moon-stars", ground: P("#141C4F", "#0C1236"), accent: "#BFCBFF" },
  { name: "Ochtend", hours: "6–12", icon: "sun-horizon", ground: P("#0B5C78", "#083F54"), accent: "#FFD08A" },
  { name: "Middag", hours: "12–18", icon: "sun", ground: P("#2046B4", "#132D77"), accent: "#F6DA6F" },
  { name: "Avond", hours: "18–24", icon: "moon", ground: P("#7A2338", "#521626"), accent: "#FFB38A" },
];
const INK = "#FFFFFF", GRAY = "#FFFFFFC7", WELL = "#FFFFFF24";

const clockAt = (now, zone) => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value;
  return { hour: p.hour % 24, minute: p.minute };
};
const hourStart = (now, zone) => Math.floor(now / 60000) * 60000 - clockAt(now, zone).minute * 60000;
const timeText = (now, zone, ctx) => formatOf(ctx.units?.hours === 12 ? "en-US" : "nl", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(new Date(now));
const dateText = (now, zone, long) => formatOf("nl", { timeZone: zone, weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" }).format(new Date(now));
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

widget = {
  layout: 2,
  settings: { timeZone: { title: "Tijdzone", type: "list", choices: Object.keys(ZONES), default: "Hier" } },
  initialState: {},
  refreshMinutes: 360,
  // Elk vol uur gaat er een straal aan
  timeline(ctx) {
    const next = hourStart(ctx.now, ZONES[settingsOf(ctx).timeZone] ?? ctx.timeZone) + HOUR;
    return Array.from({ length: 24 }, (_, i) => ({ at: next + i * HOUR, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, place = settingsOf(ctx).timeZone, zone = ZONES[place] ?? ctx.timeZone, away = !!ZONES[place];
    const { hour } = clockAt(ctx.now, zone), start = hourStart(ctx.now, zone), part = PARTS[Math.floor(hour / 6)], A = part.accent;

    const live = (z, font, o = {}) => Text(timeText(ctx.now, z, ctx), { liveClock: z, font, weight: "bold", color: INK, lineLimit: 1, minScale: 0.6, ...o });
    const ray = (h, from, to) => { const a = (97.5 + h * 15) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a); return [["M", .5 + from * x, .5 + from * y], ["L", .5 + to * x, .5 + to * y]]; };
    const ring = (size, from, ...middle) => {
      const w = size / 24, rays = (a, b, inner, paint) => b > a ? Path({ d: Array.from({ length: b - a }, (_, i) => ray(a + i, inner, .475)).flat(), lineWidth: w, lineCap: "round", width: size, height: size, ...paint }) : null;
      return ZStack({ width: size, height: size, label: "Uur " + (hour + 1) + " van 24" },
        rays(hour + 1, 24, from, { stroke: { color: INK, opacity: 0.22 } }),
        rays(0, hour, from, { stroke: A }),
        rays(hour, hour + 1, from - .045, { stroke: INK, accentable: true }),
        middle);
    };
    const date = (font, long) => t(dateText(ctx.now, zone, long), font, "semibold", { color: GRAY, minScale: 0.8 });
    const label = (font, icon) => HStack({ spacing: 6 }, Icon(part.icon, { font: icon, style: "fill", color: A }), t(away ? place : part.name, font, "semibold", { color: A }));
    // Loopt vanzelf mee tussen twee volle uren
    const hourBar = VStack({ spacing: 6, maxWidth: "infinity" },
      Progress({ timerInterval: [start, start + HOUR], tint: A, height: 8 }),
      HStack({ spacing: 8 }, t("Volgend uur", 13, "regular", { color: GRAY }), Spacer({ minLength: 0 }),
        Text({ timerInterval: [Math.min(ctx.now, start + HOUR - 2000), start + HOUR - 1000], countsDown: true, font: 13, weight: "semibold", color: INK, monospacedDigit: true, lineLimit: 1, width: 48, textAlign: "trailing", frameAlign: "trailing" })));
    const tiles = HStack({ spacing: 8, margin: { horizontal: -4 } }, PARTS.map(p => {
      const on = p === part, c = on ? p.ground : INK;
      return VStack({ spacing: 4, maxWidth: "infinity", height: 56, background: on ? A : WELL, cornerRadius: 16 },
        t(p.name, 13, "semibold", { color: c }), t(p.hours, 13, "regular", { color: on ? c : GRAY }));
    }));
    const world = List({ id: "wereld", spacing: 0 }, WORLD.map(name => {
      const z = ZONES[name], h = clockAt(ctx.now, z).hour, p = PARTS[Math.floor(h / 6)];
      return HStack({ height: f === "extraWide" ? 62 : 42, maxWidth: "infinity", spacing: 12 }, Icon(p.icon, { font: 17, style: "fill", color: A, label: p.name }),
        t(name, 15, "semibold", { maxWidth: "infinity", frameAlign: "leading" }), live(z, 15, { width: 80, textAlign: "trailing", frameAlign: "trailing" }));
    }));

    const root = { containerBackground: { linear: [part.ground, part.ground] }, tint: A, color: INK, design: "rounded", padding: 4, ...FULL };
    const face = (size, font, words, icon) => ring(size, .43, VStack({ spacing: font > 40 ? 6 : 2, width: size * .74 }, date(words, size > 300), live(zone, font, { accentable: true, maxWidth: "infinity", textAlign: "center" }), label(words, icon)));

    if (f === "small") return ZStack({ ...root, padding: 0 }, ZStack({ margin: -8 }, face(146, 34, 13, 17)));
    if (f === "medium") return HStack({ ...root, spacing: 24 },
      ring(122, .4, Icon(part.icon, { font: 48, style: "fill", color: A, label: part.name })),
      VStack({ align: "leading", spacing: 0, ...FULL }, date(15, false), live(zone, 48, { maxWidth: "infinity", frameAlign: "leading", accentable: true }), Spacer({ minLength: 0 }), hourBar));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 },
      ZStack({ ...FULL }, face(310, 48, 17, 17)),
      VStack({ spacing: 20, ...FULL }, hourBar, tiles, world));
    if (f === "large") return VStack({ ...root, spacing: 16 }, face(200, 48, 15, 17), hourBar, tiles);
    return VStack({ ...root, spacing: 18 }, face(246, 48, 15, 17), hourBar, tiles, world);
  },
  extraWide: ctx => widget.render(ctx),
};
