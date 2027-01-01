// Gewoontes: een gekleurde lamp per gewoonte. Vol is gedaan, leeg is nog open.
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
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const HUES = ["#FF5C8A", "#FFC53D", "#2FD69A", "#5AA9FF", "#B58CFF", "#FF8A4C", "#35D6E8", "#A6E34B"];
const listOf = ctx => { const names = [...new Set(String(settingsOf(ctx).habits || "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean))].slice(0, 8); return names.length ? names : ["Bewegen", "Water", "Lezen", "Buiten"]; };
const doneOn = (ctx, day) => ctx.state.log[day] ?? [];

widget = {
  layout: 2,
  settings: { habits: { title: "Gewoontes", type: "text", default: "Bewegen, Water, Lezen, Buiten" }, showStreak: { title: "Toon reeks", type: "toggle", default: true } },
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] }, // daar haalt een tweede tik het vinkje weg
  actions: {
    undo(ctx) { const day = dayOf(ctx.now, ctx.timeZone); ctx.state.log[day] = doneOn(ctx, day).slice(0, -1); },
    toggle(ctx, a) {
      const day = dayOf(ctx.now, ctx.timeZone), had = doneOn(ctx, day);
      ctx.state.log[day] = had.includes(a.name) ? had.filter(n => n !== a.name) : [...had, a.name];
      for (const key of Object.keys(ctx.state.log)) if (+key < day - 120) delete ctx.state.log[key];
    },
  },
  render(ctx) {
    const f = ctx.family, H = ctx.height, names = listOf(ctx), today = dayOf(ctx.now, ctx.timeZone), got = doneOn(ctx, today), done = names.filter(n => got.includes(n)).length, left = names.length - done;
    const run = name => streak(d => doneOn(ctx, d).includes(name) || undefined, today), say = n => n + (n === 1 ? " dag" : " dagen");
    const lamp = (on, c) => Icon(on ? "check-circle" : "circle", { font: 20, style: on ? "fill" : "bold", color: c, label: on ? "Gedaan" : "Nog open", effect: { value: on } });
    const row = h => (name, i) => { const on = got.includes(name), n = run(name), c = HUES[i % HUES.length];
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" }, lamp(on, c), VStack({ align: "leading", spacing: 4, ...LEFT }, t(name, 15, "semibold", { color: on ? GRAY : INK, minScale: 0.7 }), f === "extraLarge" && settingsOf(ctx).showStreak && n ? t(say(n), 13, "regular", { color: c }) : null),
        f !== "medium" && f !== "extraLarge" && settingsOf(ctx).showStreak && n ? t(say(n), 13, "semibold", { color: c, fixedSize: true }) : null)); };
    const list = (title, h) => List({ id: "gewoontes", spacing: 0 }, Header({ height: 32 }, t(title, 15, "semibold", { ...LEFT, minScale: 0.87 })), names.map(row(h)));
    // De ring: een boog per gewoonte
    const ring = (size, font) => { const k = names.length, w = size / 9; return ZStack({ width: size, height: size, label: done + " van " + k + " gedaan" },
      names.map((name, i) => Circle({ trim: [i / k + 0.03, (i + 1) / k - 0.03], lineWidth: w, stroke: got.includes(name) ? HUES[i % HUES.length] : { color: INK, opacity: 0.18 }, lineCap: "round", rotation: -90, width: size - w, height: size - w })),
      VStack({ spacing: 0 }, t(done + "/" + k, font, "bold", { accentable: true, contentTransition: "numericText" }), t("gedaan", 15, "regular", { color: GRAY }))); };
    const title = left ? "Vandaag" : f === "medium" || f === "extraLarge" ? "Klaar" : "Alles klaar";
    const col = (d, h) => { const list = doneOn(ctx, d), v = names.filter(n => list.includes(n)).length, w = 14, on = d === today;
      return VStack({ spacing: 6, maxWidth: "infinity" }, ZStack({ align: "bottom", width: w, height: h }, Capsule({ fill: v ? "#2FD69A" : { color: INK, opacity: 0.25 }, width: w, height: Math.max(w, v / names.length * h) })), t(sayDay(d, "nl", { weekday: "short" }), 13, on ? "bold" : "regular", { color: on ? INK : GRAY })); };
    const week = h => ZStack({ maxWidth: "infinity", label: weekOf(today, 1).filter(d => doneOn(ctx, d).length).length + " dagen bezig deze week" }, HStack({ align: "bottom", spacing: 0, maxWidth: "infinity" }, weekOf(today, 1).map(d => col(d, h))));
    const head = (size, font) => HStack({ spacing: 20, maxWidth: "infinity" }, ring(size, font), VStack({ align: "leading", spacing: 2, ...LEFT }, t("Gewoontes", 15, "regular", { color: GRAY }), t(left ? "Nog " + left : "Alles klaar", left ? 34 : 20, "bold", { contentTransition: "numericText", minScale: 0.8 }), t(sayDay(today, "nl", { weekday: "long" }), 15, "regular", { color: GRAY })));
    const weeks = 10, from = weekOf(today, 1)[0] - 7 * (weeks - 1);
    const past = VStack({ align: "leading", spacing: 0, width: 133 }, HStack({ height: 32 }, t("10 weken", 15, "semibold", LEFT)),
      Dots({ columns: 7, gap: 0.3, color: "#2FD69A", today: today - from, width: 133, height: 190, label: "De laatste 10 weken", data: Array.from({ length: 7 * weeks }, (_, i) => { const l = doneOn(ctx, from + i); return names.filter(n => l.includes(n)).length / names.length; }) }));
    const card = { ...root, align: "leading", spacing: 12 };
    if (f === "small") {
      const next = names.find(n => !got.includes(n)), c = HUES[names.indexOf(next) % HUES.length];
      const bars = HStack({ spacing: 4, height: 10, maxWidth: "infinity", label: done + " van " + names.length + " gedaan" }, names.map((n, i) => Capsule({ fill: got.includes(n) ? HUES[i % HUES.length] : { color: INK, opacity: 0.2 }, height: 10, maxWidth: "infinity" })));
      return VStack({ ...root, align: "leading", spacing: 0 },
        ZStack({ align: "topTrailing", maxWidth: "infinity" }, VStack({ align: "leading", spacing: 2, ...LEFT }, t("Gewoontes", 15, "regular", { color: GRAY }), t(left ? "Nog " + left : "Klaar", 28, "bold", { accentable: true, contentTransition: "numericText" })),
          Button({ action: "undo", hidden: !got.length }, Icon("arrow-bend-up-left", { label: "Ongedaan maken", font: 17, color: INK, width: 32, height: 32, frameAlign: "topTrailing" }))),
        Spacer({ minLength: 0 }), bars, Spacer({ minLength: 0 }),
        next ? Button({ action: "toggle", args: { name: next }, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, HStack({ spacing: 6, height: 36, maxWidth: "infinity", padding: { leading: 12, trailing: 16 }, background: c, clip: "capsule" }, Icon("check", { font: 17, weight: "semibold", color: "#10122A" }), t(next, 15, "semibold", { color: "#10122A", minScale: 0.6 })))
          : t("Morgen weer", 15, "semibold", { height: 32 }));
    }
    if (f === "medium") return HStack({ ...root, spacing: 20 }, ring(104, 28), VStack({ ...FULL, spacing: 0 }, list(title, (H - 72) / 2)));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ ...FULL, align: "leading", spacing: 24 }, head(150, 34), week(90)), VStack({ ...FULL, spacing: 0 }, list(title, 48)));
    if (f === "extraLarge") return VStack({ ...card, spacing: 20 }, head(112, 28), HStack({ align: "top", spacing: 16, height: 222 }, VStack({ ...FULL, spacing: 0 }, list(title, 47)), past), week(100));
    return VStack(card, head(104, 28), VStack({ ...FULL, spacing: 0 }, list(title, 42)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const names = listOf(ctx), got = doneOn(ctx, dayOf(ctx.now, ctx.timeZone)), n = names.filter(x => got.includes(x)).length; return Gauge({ value: n, max: names.length, valueLabel: n + "/" + names.length, label: "Gewoontes", style: "circularCapacity" }); },
    rectangular: ctx => { const names = listOf(ctx), got = doneOn(ctx, dayOf(ctx.now, ctx.timeZone)), open = names.filter(x => !got.includes(x)); return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" }, Text("Gewoontes", { font: 15, weight: "semibold" }), Text(open.length ? "Nu: " + open[0] : "Alles klaar", { font: 15, lineLimit: 1 }), Progress({ value: names.length - open.length, total: names.length })); },
    inline: ctx => { const names = listOf(ctx), got = doneOn(ctx, dayOf(ctx.now, ctx.timeZone)); return Text("Gewoontes: " + names.filter(x => got.includes(x)).length + " van " + names.length); },
  },
};
