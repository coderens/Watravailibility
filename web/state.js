const root = document.querySelector("#root"),
  dlg = document.querySelector("#dialog"),
  toastEl = document.querySelector("#toast");
const host = location.origin,
  bundled = host === "https://appassets.androidplatform.net";
const ts = () => Math.floor(Date.now() / 1000),
  zones = ["A", "B"],
  conditions = ["normal", "weak", "intermittent", "none"];
const fallbackStore = {};
function save(k, data) {
  fallbackStore[k] = data;
  try {
    localStorage.setItem("watr.2." + k, JSON.stringify(data));
  } catch {}
}
function load(k, def = null) {
  try {
    return (
      JSON.parse(localStorage.getItem("watr.2." + k)) ?? fallbackStore[k] ?? def
    );
  } catch {
    return fallbackStore[k] ?? def;
  }
}
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let filipino = load("fil", false),
  page = "home",
  mapMode = load("mapMode", "map"),
  zoneFilter = "all",
  resultFilter = "all";
let auth = load("auth"),
  offline = false,
  busy = false,
  tm,
  firstLoad = true,
  sheetInfo = "",
  chosen = "",
  chosenAt = 0;
const T = (en, ph) => (filipino ? ph : en);
const label = (k) =>
  ({
    normal: T("Normal flow", "Normal ang daloy"),
    weak: T("Weak flow", "Mahina ang daloy"),
    intermittent: T("Intermittent", "Putol-putol"),
    none: T("No flow", "Walang tubig"),
    few: T("Not enough reports", "Kulang ang ulat"),
    mixed: T("Mixed reports", "Iba-ibang ulat"),
    open: T("Ongoing", "Patuloy"),
    restored: T("Restored", "Naibalik"),
    unresolved: T("Unconfirmed", "Di nakumpirma"),
    home: T("Overview", "Buod"),
    history: T("History", "Kasaysayan"),
    alerts: T("Alerts", "Mga abiso"),
    settings: T("Settings", "Mga setting"),
    A: T("Zone A", "Sona A"),
    B: T("Zone B", "Sona B"),
    reporter: T("Household", "Sambahayan"),
    observer: T("Observer", "Tagamasid"),
    admin: T("Coordinator", "Tagapamahala"),
  })[k] || "";
const detail = (k) =>
  ({
    normal: T(
      "Steady water at its usual strength.",
      "Tuloy-tuloy at gaya ng dati ang lakas.",
    ),
    weak: T("Continuous, but slower than usual.", "Tuloy-tuloy pero mahina."),
    intermittent: T(
      "Water starts and stops.",
      "Pahinto-hinto ang agos ng tubig.",
    ),
    none: T("No water when the tap is on.", "Walang lumalabas sa gripo."),
    mixed: T(
      "Households reported different conditions.",
      "Magkakaiba ang ulat ng mga sambahayan.",
    ),
    few: T(
      "Waiting for three households to report.",
      "Kailangan ang ulat ng tatlong sambahayan.",
    ),
  })[k];
function date(t, clock = false) {
  return new Date(t * 1000).toLocaleString(filipino ? "fil-PH" : "en-US", {
    timeZone: "Asia/Manila",
    ...(clock ? {} : { month: "short", day: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
function ago(t) {
  if (!t) return T("No update", "Walang ulat");
  const dt = Math.max(0, currentTime() - t);
  if (dt < 60) return T("Just now", "Ngayon lang");
  if (dt < 3600)
    return Math.floor(dt / 60) + T(" min ago", " min ang nakalipas");
  if (dt < 86400)
    return Math.floor(dt / 3600) + T(" hr ago", " oras ang nakalipas");
  return date(t);
}
function duration(t) {
  const mins = Math.max(0, Math.round(t / 60));
  return (mins >= 60 ? Math.floor(mins / 60) + "h " : "") + ((mins % 60) + "m");
}
function notify(s) {
  clearTimeout(tm);
  const el = dlg.open ? document.getElementById("error") : null;
  if (el) {
    el.textContent = s;
    el.scrollIntoView({ block: "nearest" });
    return;
  }
  toastEl.textContent = s;
  toastEl.classList.add("show");
  tm = setTimeout(() => toastEl.classList.remove("show"), 3600);
}
function resetDemo() {
  const t = ts(),
    events = [
      ["A", 12300, 2820],
      ["B", 85500, 6540],
      ["A", 175000, 4500],
      ["B", 254000, 0],
      ["A", 354000, 5880],
      ["B", 455000, 1920],
    ].map(([zone, dt, d], i) => ({
      zone,
      id: "sample" + i,
      started: t - dt,
      ended: t - dt + (d || 21600),
      outcome: d ? "restored" : "unresolved",
      votes: 3 + (i % 4),
    }));
  return {
    user: { role: "reporter", zone: "A", alerts: t - 500000 },
    v: { A: [], B: [] },
    auto: { A: true, B: true },
    events,
    inbox: events
      .filter((e) => e.zone === "A" && e.outcome === "restored")
      .map((e) => ({ id: e.id, zone: e.zone, stamp: e.ended, votes: e.votes })),
  };
}
let demo = load("demo") || resetDemo(),
  data = auth ? load("cache") : null,
  offset = 0;
function currentTime() {
  return ts() + (auth ? offset : 0);
}
const homeZone = () => data?.user.zone || "A";
function seed(z, k, n = 4, age = 0) {
  demo.v[z] = Array.from({ length: n }, (_, i) => ({
    id: "neighbor" + i,
    flow: k === "mixed" ? (i === 0 ? "none" : "normal") : k,
    stamp: ts() - age - i * 19,
  }));
}
function advanceDemo(fresh = "") {
  const t = ts();
  demo.zones = {};
  for (const z of zones) {
    let v = demo.v[z];
    if (
      demo.auto[z] &&
      (!v.some((r) => r.id !== "me") ||
        t - Math.max(...v.filter((r) => r.id !== "me").map((r) => r.stamp)) >
          480)
    ) {
      const mine = v.find((r) => r.id === "me");
      seed(
        z,
        z === "A" ? "normal" : "weak",
        z === "A" ? 5 : 4,
        z === "A" ? 120 : 240,
      );
      if (mine) demo.v[z].push(mine);
    }
    v = demo.v[z] = demo.v[z]
      .filter((r) => t - r.stamp < 900)
      .sort((a, b) => b.stamp - a.stamp);
    let state =
      v.length < 3
        ? "few"
        : new Set(v.map((r) => r.flow)).size > 1
          ? "mixed"
          : v[0].flow;
    demo.zones[z] = {
      zone: z,
      state,
      count: v.length,
      updated: v.length >= 3 ? v[0].stamp : null,
      expires: v.length ? v[v.length - 1].stamp + 900 : null,
    };
    let e = demo.events.find((e) => e.zone === z && e.outcome === "open");
    if (e && t - e.started >= 21600) {
      e.outcome = "unresolved";
      e.ended = e.started + 21600;
      e = null;
    }
    if (!e && state === "none") {
      demo.events.unshift({
        id: "event" + t + Math.random(),
        zone: z,
        started: t,
        ended: null,
        outcome: "open",
        votes: v.length,
      });
    }
    if (e && state === "normal" && fresh === z) {
      e.outcome = "restored";
      e.ended = t;
      e.votes = v.length;
      if (demo.user.alerts && demo.user.zone === z)
        demo.inbox.unshift({ id: e.id, zone: z, stamp: t, votes: e.votes });
    }
  }
  demo.mine = demo.v[demo.user.zone].find((r) => r.id === "me") || null;
  demo.time = t;
  save("demo", demo);
  return demo;
}
function simulate(k) {
  const z = homeZone();
  if (k === "reset") {
    demo = resetDemo();
    save("seenDemo", 0);
  } else {
    demo.auto[z] = false;
    seed(z, k, k === "few" ? 0 : 3);
  }
  const top = demo.inbox[0]?.id;
  data = advanceDemo(z);
  closeDialog();
  page = "home";
  render();
  if (top !== demo.inbox[0]?.id && k !== "reset")
    notify(
      T(
        "Demo alert · Normal flow reported again",
        "Demo · Normal na ulit ang daloy",
      ),
    );
  else
    notify(
      k === "reset"
        ? T("Sample data reset", "Na-reset ang demo")
        : label(z) + " · " + label(data.zones[z].state),
    );
}
const seenKey = () => (auth ? "seenPilot" : "seenDemo");
function alertText(a) {
  return T(
    a.votes +
      " households in " +
      label(a.zone) +
      " reported normal flow again. Check your own tap.",
    a.votes +
      " sambahayan sa " +
      label(a.zone) +
      " ang nag-ulat na normal na ulit ang daloy. Tingnan ang iyong gripo.",
  );
}
function updateState(s) {
  const last = data?.inbox?.[0],
    fresh = s.inbox?.[0];
  data = s;
  offset = s.time - ts();
  offline = false;
  save("cache", data);
  if (
    !firstLoad &&
    fresh &&
    fresh.id !== last?.id &&
    s.user.alerts &&
    fresh.stamp >= s.user.alerts
  ) {
    if (!dlg.open) notify(alertText(fresh));
    if (window.AndroidHost) AndroidHost.alert(fresh.id, alertText(fresh));
  }
  firstLoad = false;
  if (window.AndroidHost)
    AndroidHost.configure(auth.url, auth.code, !!s.user.alerts, filipino);
}
function safeUrl(raw) {
  const u = new URL(raw);
  if (
    !(
      (u.protocol === "https:" && u.host) ||
      (u.origin === host && u.protocol === "http:")
    ) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    u.pathname !== "/"
  )
    throw Error("URL");
  return u.origin;
}
async function api(path, body, session = auth) {
  const c = new AbortController(),
    timer = setTimeout(() => c.abort(), 9500);
  try {
    const r = await fetch(safeUrl(session.url) + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + session.code,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: c.signal,
    });
    if (!r.ok)
      throw Object.assign(Error("Request failed"), { status: r.status });
    const result = await r.json();
    // Reject unexpected markup before presenting any fields from the study API.
    function validate(value) {
      if (typeof value === "string" && /[<>"'&]/.test(value))
        throw Error("Invalid response");
      if (value !== null && typeof value === "object")
        Object.entries(value).forEach(([key, v]) => {
          if (key !== "reason") validate(v);
        });
    }
    validate(result);
    return result;
  } finally {
    clearTimeout(timer);
  }
}
function logout() {
  if (window.AndroidHost) AndroidHost.configure("", "", false, filipino);
  auth = null;
  save("auth", null);
  save("cache", null);
  save("seenPilot", 0);
  offline = false;
  firstLoad = true;
  page = "home";
  offset = 0;
  data = advanceDemo();
  closeDialog();
  render();
}
function fail(e) {
  if (e.status === 401 && auth) {
    logout();
    notify(
      T(
        "Code disabled. Returned to demo.",
        "Di gumagana ang code. Bumalik sa demo.",
      ),
    );
    return;
  }
  if (!e.status && auth) offline = true;
  if (e.status === 409) chosenAt = 0;
  notify(
    e.status === 409
      ? T(
          "Check your tap and select again.",
          "Tingnan ang gripo at pumili ulit.",
        )
      : e.status === 401
        ? T("Check your access code.", "Suriin ang iyong code.")
        : T(
            "Unable to connect. Check the address and network.",
            "Hindi makakonekta. Suriin ang address at internet.",
          ),
  );
}
async function sync() {
  if (busy || dlg.open || document.hidden) return;
  if (auth) {
    busy = true;
    try {
      updateState(await api("state"));
    } catch (e) {
      if (e.status === 401) {
        logout();
        notify(T("Code inactive", "Di aktibo ang code"));
      } else offline = true;
    } finally {
      busy = false;
    }
  } else data = advanceDemo();
  if (
    !dlg.open &&
    !["SELECT", "INPUT"].includes(document.activeElement.tagName)
  )
    render();
}
async function act(work) {
  if (busy) {
    notify(T("Syncing. Try again shortly.", "Nagsi-sync. Subukan muli."));
    return;
  }
  busy = true;
  try {
    await work();
  } catch (e) {
    fail(e);
  } finally {
    busy = false;
  }
}
