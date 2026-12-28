function btn(action, content, c = "", title = "") {
  return (
    '<button type="button" data-go="' +
    esc(action) +
    '" class="' +
    c +
    '"' +
    (title
      ? ' aria-label="' + esc(title) + '" title="' + esc(title) + '"'
      : "") +
    ">" +
    content +
    "</button>"
  );
}
const chev = '<span class="chev">' + icon("right") + "</span>";
const ico = (i, tone = "") =>
  '<span class="ico ' + tone + '">' + icon(i) + "</span>";
function row(action, left, title, sub = "", end = chev) {
  const inside =
    left +
    '<span class="grow">' +
    title +
    (sub ? "<small>" + sub + "</small>" : "") +
    "</span>" +
    end;
  return action
    ? btn(action, inside, "row")
    : '<div class="row">' + inside + "</div>";
}
const pill = (k) =>
  '<span class="pill ' +
  k +
  '"><span class="dot"></span>' +
  label(k) +
  "</span>";
const panel = (s) => '<section class="panel">' + s + "</section>";
const empty = (k, title, sub) =>
  '<div class="empty">' +
  ico(k) +
  "<h3>" +
  title +
  "</h3><p>" +
  sub +
  "</p></div>";
const note = (s) =>
  '<div class="note">' + icon("info") + "<span>" + s + "</span></div>";
const title = (a, b = "") =>
  '<div class="titleblock"><h1>' +
  a +
  "</h1>" +
  (b ? '<p class="muted spaced">' + b + "</p>" : "") +
  "</div>";
function bar() {
  const role = data?.user.role || "reporter";
  let name =
    page === "home"
      ? role === "admin"
        ? T("Pilot dashboard", "Pamamahala")
        : role === "observer"
          ? T("Tap checks", "Pagsusuri")
          : T("Greater Lagro", "Greater Lagro")
      : label(page);
  const head =
    page === "home" && role === "reporter"
      ? btn("zones", "<h1>" + name + "</h1>" + icon("down"), "place")
      : "<h1>" + name + "</h1>";
  const sub =
    page === "home"
      ? '<div class="subplace">' +
        icon("pin") +
        (role === "reporter"
          ? T("Quezon City, Philippines", "Lungsod Quezon, Pilipinas")
          : "Greater Lagro · " +
            (role === "admin" ? label(role) : label(homeZone()))) +
        "</div>"
      : "";
  const tools =
    '<div class="tools">' +
    (auth
      ? btn(
          "connection",
          icon("server") +
            (offline ? T("Offline", "Offline") : T("Pilot", "Pilot")),
          "tag",
        )
      : btn("demo", icon("demo") + "Demo", "tag demo")) +
    btn(
      "lang",
      icon("globe") + (filipino ? "FIL" : "EN"),
      "tag",
      T("Switch to Filipino", "Gamitin ang English"),
    ) +
    "</div>";
  return (
    '<div class="mobile brandbar">' +
    brand +
    tools +
    '</div><div class="bar"><div>' +
    head +
    sub +
    '</div><div class="desktop">' +
    tools +
    "</div></div>"
  );
}
function hero() {
  const z = homeZone(),
    s = data.zones[z],
    k = s.state;
  const line = offline
    ? T("Last synced ", "Huling sync ") + date(data.time, true)
    : s.count +
      T(s.count === 1 ? " household" : " households", " sambahayan") +
      (s.updated ? " · " + ago(s.updated) : "");
  const heading = offline ? T("Offline", "Offline") : label(k);
  return (
    '<section class="hero">' +
    heroArt +
    btn(
      "zones",
      '<span class="dot"></span>' + label(z) + icon("down"),
      "zone " + k,
    ) +
    '<h2 class="' +
    (heading.length > 13 ? "long" : "") +
    '">' +
    heading +
    '</h2><span class="meta">' +
    icon("users") +
    line +
    "</span>" +
    (offline
      ? btn("retry", icon("history") + T("Try again", "Subukan muli"), "white")
      : btn(
          "report",
          icon("plus") + T("Report water flow", "Mag-ulat ng daloy"),
          "white",
        )) +
    "</section>"
  );
}
function svgMap(full = false) {
  const color = {
    normal: "#1ca477",
    weak: "#da9611",
    none: "#df5365",
    intermittent: "#da7320",
    mixed: "#8990ac",
    few: "#8990ac",
  };
  const c = (z) => color[data.zones[z].state];
  const shape = mapArt()
    .replace("#26a77c", c("A"))
    .replace("#65e2ad", c("A"))
    .replace("#d59937", c("B"))
    .replace("#fac257", c("B"));
  return (
    '<div class="map">' +
    shape +
    zones
      .map((z) =>
        btn(
          "zone:" + z,
          icon("water") + label(z),
          "pin " + z.toLowerCase() + " " + data.zones[z].state,
          label(z) + " · " + label(data.zones[z].state),
        ),
      )
      .join("") +
    (!full
      ? btn(
          "expand",
          icon("expand"),
          "expand",
          T("Expand map", "Palakihin ang mapa"),
        )
      : "") +
    '<small class="mapnote">' +
    T("Schematic map", "Payak na mapa") +
    "</small></div>"
  );
}
function zoneRows() {
  return (
    '<div class="maprows">' +
    zones
      .map((z) => {
        const s = data.zones[z];
        return row(
          "zone:" + z,
          ico(s.state, s.state),
          label(z) +
            (z === homeZone()
              ? ' <span style="color:var(--blue);font-size:11px"> · ' +
                T("You", "Ikaw") +
                "</span>"
              : ""),
          s.updated
            ? s.count + T(" reports · ", " ulat · ") + ago(s.updated)
            : detail("few"),
          pill(s.state),
        );
      })
      .join("") +
    "</div>"
  );
}
function neighborhood() {
  return (
    '<section class="panel neighborhood"><div class="spread panelhead"><h2>' +
    T("Neighborhood", "Kapitbahayan") +
    '</h2><div class="switcher">' +
    ["map", "list"]
      .map((k) =>
        btn(
          "mode:" + k,
          icon(k) + (k === "map" ? T("Map", "Mapa") : T("List", "Lista")),
          mapMode === k ? "selected" : "",
        ),
      )
      .join("") +
    "</div></div>" +
    (mapMode === "map" ? svgMap() : "") +
    zoneRows() +
    (mapMode === "list"
      ? '<div class="spaced">' +
        note(
          T(
            "Only the latest report from each household counts. Reports expire after 15 minutes.",
            "Pinakabagong ulat lang bawat bahay ang binibilang. Mawawala ito pagkalipas ng 15 minuto.",
          ),
        ) +
        "</div>"
      : "") +
    "</section>"
  );
}
function eventRow(e) {
  const k = e.outcome;
  return row(
    "event:" + e.id,
    ico(k === "restored" ? k : k === "open" ? "none" : "clock", k),
    label(e.zone) +
      " · " +
      (k === "open"
        ? T("No flow", "Walang daloy")
        : k === "restored"
          ? duration(e.ended - e.started)
          : T("No update", "Walang balita")),
    date(e.started),
    pill(k),
  );
}
function overview() {
  return (
    '<div class="grid">' +
    hero() +
    neighborhood() +
    '<section class="panel history"><div class="spread panelhead topless"><h2>' +
    T("Recent interruptions", "Mga pagkawala ng tubig") +
    "</h2>" +
    btn("go:history", T("See all", "Lahat") + icon("right"), "link") +
    "</div>" +
    (data.events.slice(0, 3).map(eventRow).join("") ||
      empty(
        "history",
        T("No interruptions yet", "Wala pang naitala"),
        T(
          "Confirmed interruptions will appear here.",
          "Dito lalabas ang mga kumpirmadong pagkawala.",
        ),
      )) +
    "</section></div>" +
    '<div class="statusline">' +
    (data.mine
      ? btn(
          "report",
          icon("check") +
            T("Your report · ", "Ulat mo · ") +
            label(data.mine.flow),
          "link",
        )
      : btn(
          "about",
          icon("info") + T("How reports work", "Paano ito gumagana"),
          "link",
        )) +
    '<span class="hint">' +
    (auth
      ? T("Pilot data", "Datos ng pilot")
      : T("Sample data", "Halimbawang datos")) +
    "</span></div>"
  );
}
function select(id, keys, current, all) {
  return (
    '<select id="' +
    id +
    '" aria-label="' +
    all +
    '">' +
    keys
      .map(
        (k) =>
          '<option value="' +
          k +
          '" ' +
          (current === k ? "selected" : "") +
          ">" +
          (k === "all" ? all : label(k)) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function historyPage() {
  const events = data.events.filter(
    (e) =>
      (zoneFilter === "all" || e.zone === zoneFilter) &&
      (resultFilter === "all" || e.outcome === resultFilter),
  );
  return (
    '<div class="narrow"><p class="muted">' +
    T(
      "Community-reported interruptions in Greater Lagro. Times shown in Philippine time.",
      "Mga pagkawala ng tubig sa Greater Lagro. Oras sa Pilipinas.",
    ) +
    '</p><div class="filters">' +
    select(
      "zoneFilter",
      ["all", "A", "B"],
      zoneFilter,
      T("All zones", "Lahat ng sona"),
    ) +
    select(
      "resultFilter",
      ["all", "open", "restored", "unresolved"],
      resultFilter,
      T("All outcomes", "Lahat ng resulta"),
    ) +
    "</div>" +
    panel(
      events.map(eventRow).join("") ||
        empty(
          "clock",
          T("No matching records", "Walang rekord"),
          T("Try another filter.", "Sumubok ng ibang filter."),
        ),
    ) +
    '<div class="spaced">' +
    note(
      T(
        "Durations reflect the time between reports. Actual tap conditions may have changed earlier.",
        "Batay ang tagal sa oras ng mga ulat. Maaaring mas maagang nagbago ang daloy.",
      ),
    ) +
    "</div></div>"
  );
}
function toggle() {
  const on = !!data.user.alerts;
  return row(
    "toggle",
    ico("alerts"),
    T("Restoration alerts", "Abiso sa pagbabalik"),
    label(homeZone()) + " · " + (on ? T("On", "Bukas") : T("Off", "Patay")),
    '<span class="toggle ' + (on ? "yes" : "") + '"></span>',
  );
}
function alertsPage() {
  save(seenKey(), data.inbox[0]?.id || 0);
  return (
    '<div class="vstack narrow">' +
    panel(
      toggle() +
        '<div class="details spaced">' +
        T(
          "Get an alert when at least three households agree that flow is back to normal after a reported interruption.",
          "Makakatanggap ka ng abiso kapag nagkasundo ang tatlo o higit pang sambahayan na bumalik na ang normal na daloy.",
        ) +
        "</div>" +
        (!auth
          ? btn(
              "demo",
              T("Try a demo outage", "Subukan ang demo") + icon("right"),
              "link",
            )
          : '<div class="spaced">' +
            note(
              window.AndroidHost
                ? T(
                    "Android may delay alerts in the background. Open the app for the latest status.",
                    "Maaaring maantala ang abiso. Buksan ang app para sa pinakabagong ulat.",
                  )
                : T(
                    "Keep this page open for new alerts.",
                    "Panatilihing nakabukas ang pahinang ito para sa mga abiso.",
                  ),
            ) +
            "</div>"),
    ) +
    panel(
      "<h2>" +
        T("Inbox", "Mga natanggap") +
        "</h2>" +
        (data.inbox
          .map((a) =>
            row(
              "event:" + a.id,
              ico("restored", "normal"),
              T("Normal flow reported", "Normal na ulit ang daloy") +
                " · " +
                label(a.zone),
              date(a.stamp),
            ),
          )
          .join("") ||
          empty(
            "alerts",
            T("No alerts yet", "Wala pang abiso"),
            T(
              "Your restoration notices will appear here.",
              "Dito lalabas ang mga abiso.",
            ),
          )),
    ) +
    "</div>"
  );
}
function settingsPage() {
  return (
    '<div class="vstack narrow">' +
    panel(
      "<h2>" +
        T("Preferences", "Mga kagustuhan") +
        "</h2>" +
        row(
          "lang",
          ico("globe"),
          T("Language", "Wika"),
          filipino ? "Filipino" : "English",
        ) +
        (data.user.role === "reporter"
          ? row(
              "zones",
              ico("pin"),
              T("Your area", "Iyong lugar"),
              "Greater Lagro · " + label(homeZone()),
            ) + toggle()
          : "") +
        row(
          "connection",
          ico("server"),
          T("Pilot connection", "Koneksyon sa pilot"),
          auth
            ? esc(auth.url) + " · " + label(data.user.role)
            : T(
                "Demo · data stays on this device",
                "Demo · sa device lang ang datos",
              ),
        ),
    ) +
    panel(
      "<h2>" +
        T("Support", "Tulong") +
        "</h2>" +
        (!auth
          ? row(
              "demo",
              ico("demo"),
              T("Demo controls", "Mga kontrol ng demo"),
              T(
                "Simulate an outage or reset sample data",
                "Gayahin ang pagkawala o i-reset ang demo",
              ),
            )
          : "") +
        row("about", ico("info"), T("How reports work", "Paano ito gumagana")) +
        row(
          "privacy",
          ico("shield"),
          T("Privacy and data", "Pagkapribado at datos"),
        ),
    ) +
    '<p class="hint">Watravailibility 1.0 · Greater Lagro</p></div>'
  );
}
function observer() {
  return (
    '<div class="vstack narrow">' +
    (data.promptUntil && !offline
      ? '<div class="notice">' +
        T("Please check your tap before ", "Tingnan ang gripo bago mag-") +
        date(data.promptUntil, true) +
        ".</div>"
      : "") +
    panel(
      "<h2>" +
        T("Independent observation", "Hiwalay na obserbasyon") +
        '</h2><p class="details spaced">' +
        T(
          "Check your own tap without consulting the map. Your observation stays separate from the public reports.",
          "Suriin ang gripo nang hindi tinitingnan ang mapa. Hiwalay ang obserbasyon sa mga pampublikong ulat.",
        ) +
        "</p>" +
        btn(
          "report",
          icon("plus") + T("Record a check", "Magtala"),
          "solid full spaced",
        ),
    ) +
    panel(
      "<h2>" +
        T("Your checks", "Mga tala mo") +
        "</h2>" +
        data.checks
          .map((r) =>
            row("", ico(r.flow, r.flow), label(r.flow), date(r.stamp), ""),
          )
          .join(""),
    ) +
    "</div>"
  );
}
function adminPage() {
  return (
    '<div class="vstack">' +
    panel(
      '<div class="spread"><h2>' +
        T("Pilot tools", "Mga tool") +
        "</h2>" +
        btn("invite", icon("plus") + T("Invite", "Imbitahan"), "solid") +
        "</div>" +
        zoneRows() +
        '<div class="flex spaced" style="flex-wrap:wrap">' +
        btn("snapshot", T("Save snapshot", "Itala ang kalagayan"), "soft") +
        btn(
          "export",
          icon("export") + T("Export results", "I-export"),
          "outline",
        ) +
        "</div>",
    ) +
    '<div class="grid">' +
    panel(
      "<h2>" +
        T("Access codes", "Mga code") +
        "</h2>" +
        data.members
          .map((m) =>
            row(
              m.active ? "disable:" + m.id : "",
              ico("users"),
              label(m.zone) + " · " + label(m.role),
              esc(m.id.slice(0, 8)),
              m.active ? chev : T("Inactive", "Di aktibo"),
            ),
          )
          .join(""),
    ) +
    panel(
      "<h2>" +
        T("Review reports", "Mga ulat") +
        "</h2>" +
        data.reports
          .map((r) =>
            row(
              "remove:" + r.id,
              ico(r.flow, r.flow),
              label(r.zone) + " · " + label(r.flow),
              date(r.stamp),
            ),
          )
          .join(""),
    ) +
    panel(
      "<h2>" +
        T("Snapshots", "Mga naitala") +
        "</h2>" +
        data.snapshots
          .map((r) =>
            row(
              "",
              ico(r.state, r.state),
              label(r.zone) + " · " + label(r.state),
              date(r.stamp),
              "",
            ),
          )
          .join(""),
    ) +
    panel(
      "<h2>" +
        T("Independent checks", "Mga obserbasyon") +
        "</h2>" +
        data.checks
          .map((r) =>
            row(
              "",
              ico(r.flow, r.flow),
              label(r.zone) + " · " + label(r.flow),
              date(r.stamp),
              "",
            ),
          )
          .join(""),
    ) +
    "</div></div>"
  );
}
function render() {
  const role = data?.user.role || "reporter";
  if (!data) {
    root.innerHTML =
      "<main>" +
      panel(
        btn("connection", T("Pilot connection", "Koneksyon sa pilot"), "soft"),
      ) +
      "</main>";
    return;
  }
  const show =
    role === "observer"
      ? ["home", "settings"]
      : role === "admin"
        ? ["home", "history", "settings"]
        : ["home", "history", "alerts", "settings"];
  if (!show.includes(page)) page = "home";
  const view =
    page === "history"
      ? historyPage()
      : page === "settings"
        ? settingsPage()
        : page === "alerts"
          ? alertsPage()
          : role === "admin"
            ? adminPage()
            : role === "observer"
              ? observer()
              : overview();
  const unread = data.inbox?.[0] && load(seenKey()) !== data.inbox[0].id;
  const nav =
    "<nav>" +
    show
      .map((k) =>
        btn(
          "go:" + k,
          '<span class="icbox ' +
            (k === "alerts" && unread ? "pip" : "") +
            '">' +
            icon(k) +
            "</span>" +
            label(k),
          page === k ? "on" : "",
        ),
      )
      .join("") +
    "</nav>";
  root.innerHTML =
    "<aside>" +
    brand +
    nav +
    '<div class="asidebottom">' +
    btn(
      "connection",
      icon("server") +
        (auth
          ? T("Connected pilot", "Pilot")
          : T("Connect to pilot", "Ikonekta sa pilot")),
    ) +
    "<small>" +
    (auth ? label(role) : T("Using sample data", "Halimbawang datos")) +
    '</small></div></aside><main><div class="content">' +
    bar() +
    (offline
      ? '<div class="notice">' +
        T("Offline · Last synced ", "Offline · Huling sync ") +
        date(data.time) +
        T(
          ". Cached data only. Reporting is paused.",
          ". Naka-save na datos lang. Naka-pause ang pag-uulat.",
        ) +
        "</div>"
      : "") +
    view +
    "</div></main>";
}
