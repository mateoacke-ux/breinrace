// Jaar in kleur: elke stip is een dag, van januari (roze) tot december (paars).
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings ?? {}).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = { light: "#0E1238", dark: "#090C28" }, INK = "#FFFFFF", GRAY = "#FFFFFFC7", WELL = "#FFFFFF1F";
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: "#FFFFFF", color: INK, design: "rounded", padding: 4, ...FULL };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const STOPS = ["#FF5C8A", "#FF8A4C", "#FFC53D", "#A6E34B", "#2FD69A", "#35C8F5", "#5B8CFF", "#A97BFF"];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hue = s => { const x = Math.min(0.9999, Math.max(0, s)) * (STOPS.length - 1), i = Math.floor(x), a = rgb(STOPS[i]), b = rgb(STOPS[i + 1]); return "#" + a.map((v, k) => Math.round(v + (b[k] - v) * (x - i)).toString(16).padStart(2, "0")).join(""); };
const days = n => n + (n === 1 ? " dag" : " dagen");

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, today = dayOf(ctx.now, ctx.timeZone), { year, month } = partsOf(today), n = dayOfYear(today), total = dayOfYear(dayAt(year, 12, 31)), left = total - n, TINT = hue((n - 1) / total);
    const dots = (columns, width) => { const rows = Math.ceil(total / columns); return Dots({ columns, gap: 0.28, color: TINT, today: n - 1, width, height: width / columns * rows, label: n + " van " + total + " dagen voorbij",
      data: Array.from({ length: total }, (_, i) => hue(i / total) + (i < n ? "" : "6B")) }); };
    const hero = (size, label = "Nog in " + year) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: GRAY }), t(left ? days(left) : "Laatste dag", size, "bold", { accentable: true, contentTransition: "numericText", minScale: 0.7 }));
    const so = t("Dag " + n + " van " + total, 15, "regular", { color: GRAY });
    const name = (m, width) => sayDay(dayAt(year, m, 1), "nl", { month: width });
    const inMonth = daysInMonth(year, month) - partsOf(today).n;
    const top = HStack({ align: "bottom", spacing: 8, maxWidth: "infinity" }, hero(34), Spacer({ minLength: 0 }), VStack({ padding: { bottom: 6 } }, so));
    const tile = h => m => { const on = m === month, c = hue((m - 0.5) / 12), len = daysInMonth(year, m);
      return VStack({ align: "leading", spacing: 6, height: h, maxWidth: "infinity", frameAlign: "leading", padding: { horizontal: 12 }, background: on ? c : WELL, cornerRadius: 10 },
        t(name(m, "short"), 13, "semibold", { color: on ? "#10122A" : c }), t(m < month ? "voorbij" : on ? "nog " + inMonth : days(len), 13, "regular", { color: on ? "#10122A" : GRAY })); };
    const months = h => VStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, [0, 1, 2, 3].map(r => HStack({ spacing: 8 }, [1, 2, 3].map(c => tile(h)(r * 3 + c)))));
    const gap = Spacer({ minLength: 0 }), card = { ...root, align: "leading", spacing: 0 };
    if (f === "small") return VStack(card, hero(28), gap, dots(27, ctx.width - 40));
    if (f === "medium") return HStack({ ...root, spacing: 16 }, VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "leading" }, hero(28), gap, so), dots(22, 154));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 0, ...FULL }, top, gap, dots(23, 334)), VStack({ ...FULL }, months(73.5)));
    if (f === "extraLarge") return VStack(card, top, gap, dots(23, ctx.width - 40), gap, months(46));
    return VStack(card, top, gap, dots(23, ctx.width - 40), gap, HStack({ spacing: 8, maxWidth: "infinity" }, t(name(month, "long"), 15, "semibold", { color: TINT }), gap, t("nog " + days(inMonth), 15, "regular", { color: GRAY })));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = dayOf(ctx.now, ctx.timeZone), e = dayOfYear(dayAt(partsOf(d).year, 12, 31)); return Gauge({ value: dayOfYear(d), max: e, valueLabel: String(e - dayOfYear(d)), label: "Dagen over dit jaar", style: "circularCapacity" }); },
    rectangular: ctx => { const d = dayOf(ctx.now, ctx.timeZone), y = partsOf(d).year, e = dayOfYear(dayAt(y, 12, 31)), n = dayOfYear(d); return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" }, Text(String(y), { font: 15, weight: "semibold" }), Text("nog " + days(e - n), { font: 15, lineLimit: 1 }), Progress({ value: n, total: e })); },
    inline: ctx => { const d = dayOf(ctx.now, ctx.timeZone), y = partsOf(d).year; return Text(y + ": nog " + days(dayOfYear(dayAt(y, 12, 31)) - dayOfYear(d))); },
  },
};
