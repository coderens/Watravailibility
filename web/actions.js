function closeDialog() {
  if (dlg.open) dlg.close();
  sheetInfo = "";
  dlg.innerHTML = "";
}
function modal(name, head, body) {
  sheetInfo = name;
  dlg.innerHTML =
    '<div class="spread"><h2 id="dialog-title">' +
    head +
    "</h2>" +
    btn("close", icon("x"), "round", T("Close", "Isara")) +
    '</div><div class="stack">' +
    body +
    '<p role="alert" id="error" class="error"></p></div>';
  dlg.setAttribute("aria-labelledby", "dialog-title");
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function reportDialog() {
  if (offline) {
    notify(
      T(
        "Reconnect and check your tap again.",
        "Kumonekta at tingnan muli ang gripo.",
      ),
    );
    return;
  }
  chosen = "";
  chosenAt = 0;
  const obs = data.user.role === "observer";
  modal(
    "report",
    obs
      ? T("Record a tap check", "Magtala ng obserbasyon")
      : T("Report water flow", "Mag-ulat ng daloy"),
    '<p class="muted">' +
      label(homeZone()) +
      " · " +
      T(
        "What is coming out of your tap right now?",
        "Ano ang daloy sa gripo mo ngayon?",
      ) +
      "</p>" +
      conditions
        .map((k) =>
          btn(
            "choose:" + k,
            ico(k, k) +
              '<span class="grow">' +
              label(k) +
              "<small>" +
              detail(k) +
              '</small></span><span class="radio"></span>',
            "option",
          ),
        )
        .join("") +
      '<p class="hint">' +
      (!auth
        ? T(
            "Demo only. Your report stays on this device.",
            "Demo lamang. Sa device lang ang ulat.",
          )
        : obs
          ? T(
              "Only the research team can see this check.",
              "Para lang ito sa mga mananaliksik.",
            )
          : T(
              "Your latest report counts for 15 minutes and replaces your previous one.",
              "Papalitan ng bagong ulat ang nauna at bibilangin ito sa loob ng 15 minuto.",
            )) +
      "</p>" +
      '<button class="solid full" data-go="send" disabled>' +
      T("Submit report", "Ipadala ang ulat") +
      "</button>",
  );
}
function eventDialog(id) {
  const e = data.events.find((e) => e.id === id);
  if (!e) return;
  modal(
    "event",
    T("Interruption details", "Detalye ng pagkawala"),
    '<div class="flex"><b>' +
      label(e.zone) +
      "</b>" +
      pill(e.outcome) +
      "</div>" +
      "<div>" +
      row(
        "",
        ico("none", "none"),
        T("No flow reported", "Walang tubig"),
        date(e.started),
        "",
      ) +
      (e.ended
        ? row(
            "",
            ico(e.outcome === "restored" ? "restored" : "clock", e.outcome),
            label(e.outcome),
            date(e.ended),
            "",
          )
        : "") +
      "</div>" +
      (e.outcome === "restored"
        ? '<p class="details">' +
          alertText(e) +
          '</p><p class="subtle">' +
          T("Time between reports", "Pagitan ng mga ulat") +
          " · " +
          duration(e.ended - e.started) +
          "</p>"
        : note(
            e.outcome === "open"
              ? T(
                  "Waiting for reports of normal flow. Check the latest zone status before making plans.",
                  "Naghihintay ng ulat ng normal na daloy. Suriin ang kasalukuyang kalagayan.",
                )
              : T(
                  "No return to normal was confirmed within six hours.",
                  "Walang kumpirmasyon sa loob ng anim na oras.",
                ),
          )) +
      btn("close", T("Done", "Tapos"), "soft"),
  );
}
function connection() {
  if (location.protocol === "file:" && !bundled) {
    modal(
      "connection",
      T("Pilot connection", "Koneksyon sa pilot"),
      note(
        T(
          "This standalone preview runs locally. Use the Android app or open your study server in a browser to join a shared pilot.",
          "Para lang sa demo ang file na ito. Buksan ang Android app o ang pilot server sa browser para makasali.",
        ),
      ) + btn("close", T("Done", "Tapos"), "soft"),
    );
    return;
  }
  const def = location.protocol.startsWith("http") && !bundled ? host : "";
  modal(
    "connection",
    T("Pilot connection", "Koneksyon sa pilot"),
    auth
      ? '<p class="details">' +
          esc(auth.url) +
          "<br>" +
          label(data?.user.role) +
          " · " +
          label(homeZone()) +
          "</p>" +
          note(
            T(
              "Disconnecting clears pilot data from this device. Keep your access code to sign back in.",
              "Mabubura ang lokal na datos kapag nadiskonekta. Itago ang code para makabalik.",
            ),
          ) +
          btn(
            "logout",
            T("Disconnect and return to demo", "Bumalik sa demo"),
            "danger",
          )
      : '<p class="muted">' +
          T(
            "Use the server address and private access code provided by your study coordinator. Only connect to a server you trust.",
            "Gamitin ang server address at pribadong code mula sa tagapamahala ng pag-aaral.",
          ) +
          "</p>" +
          '<label>Server URL<input id="url" inputmode="url" autocapitalize="none" placeholder="https://…" value="' +
          esc(def) +
          '"></label><label>' +
          T("Access code", "Pribadong code") +
          '<input id="code" type="password" autocomplete="off" autocapitalize="none"></label>' +
          note(
            T(
              "A pilot report shares your zone, household code identifier, flow and time with the study server. No GPS needed.",
              "Ipapadala ang sona, ID, daloy at oras sa server ng pilot. Hindi kailangan ng GPS.",
            ),
          ) +
          btn("join", T("Connect", "Kumonekta"), "solid") +
          btn(
            "close",
            T("Keep exploring the demo", "Manatili sa demo"),
            "soft",
          ),
  );
}
function zoneDialog(z) {
  const s = data.zones[z],
    home = homeZone() === z;
  modal(
    "zone",
    label(z),
    ' <div class="flex">' +
      pill(s.state) +
      "<b>" +
      s.count +
      T(" reports", " ulat") +
      "</b></div><p>" +
      detail(s.state) +
      "</p>" +
      (s.updated
        ? '<p class="subtle">' +
          T("Latest report", "Huling ulat") +
          " · " +
          date(s.updated) +
          "</p>"
        : "") +
      (home
        ? btn(
            "report",
            icon("plus") + T("Report water flow", "Mag-ulat ng daloy"),
            "solid",
          )
        : auth
          ? note(
              T(
                "Your household can only report in its assigned zone.",
                "Sa takdang sona lang maaaring mag-ulat.",
              ),
            )
          : btn(
              "setzone:" + z,
              T("Use this demo zone", "Gamitin ang demo zone na ito"),
              "solid",
            )) +
      btn(
        "go:history:" + z,
        T("View zone history", "Tingnan ang kasaysayan"),
        "soft",
      ),
  );
}
function demoDialog() {
  const open = demo.events.some(
    (e) => e.zone === homeZone() && e.outcome === "open",
  );
  modal(
    "demo",
    T("Demo controls", "Mga kontrol ng demo"),
    '<p class="details">' +
      T(
        "Explore sample reports without contacting a utility. Pick a scenario to replace the current votes for ",
        "Subukan ang mga halimbawang ulat. Palitan ang kasalukuyang ulat sa ",
      ) +
      label(homeZone()) +
      ".</p>" +
      "<div>" +
      row(
        "sim:none",
        ico("none", "none"),
        T("Simulate an outage", "Gayahin ang pagkawala"),
        T("Three households report no flow", "Tatlong bahay ang walang tubig"),
      ) +
      row(
        "sim:normal",
        ico("restored", "normal"),
        T("Simulate recovery", "Gayahin ang pagbabalik"),
        open && data.user.alerts
          ? T("Sends one demo alert", "Magpapadala ng isang demo na abiso")
          : T(
              "Start an outage and enable alerts first to see a notice.",
              "Magsimula ng pagkawala at buksan ang abiso muna.",
            ),
      ) +
      row(
        "sim:mixed",
        ico("mixed", "mixed"),
        T("Conflicting reports", "Iba-ibang ulat"),
      ) +
      row(
        "sim:few",
        ico("clock", "few"),
        T("Clear current votes", "Alisin ang mga boto"),
      ) +
      "</div>" +
      btn(
        "sim:reset",
        T("Reset all sample data", "I-reset ang lahat ng demo"),
        "soft",
      ) +
      btn("connection", T("Connect to pilot", "Ikonekta sa pilot"), "link"),
  );
}
function about() {
  modal(
    "about",
    T("How reports work", "Paano ito gumagana"),
    '<p class="details">' +
      T(
        "Each household has one vote. Only the latest report from the past 15 minutes counts. Three or more households must agree, with no conflicting votes, to show a clear condition.",
        "Isang boto bawat sambahayan. Ang pinakahuling ulat sa loob ng 15 minuto lang ang bibilangin. Kailangan ng tatlo o higit pang magkakatugmang ulat at walang salungat na boto.",
      ) +
      "</p>" +
      "<div>" +
      conditions
        .map((k) => row("", ico(k, k), label(k), detail(k), ""))
        .join("") +
      "</div>" +
      note(
        T(
          "A report describes tap flow. It cannot confirm water quality, measured pressure or the condition at every address. The map illustrates pilot zones only.",
          "Daloy lang ang inilalarawan ng ulat. Hindi nito sinusukat ang kalidad o presyon ng tubig. Halimbawa lang ang mapa.",
        ),
      ) +
      btn("close", T("Got it", "Nauunawaan ko"), "soft"),
  );
}
async function handle(action) {
  const [k, v, x] = action.split(":");
  switch (k) {
    case "go":
      page = v;
      zoneFilter = x || "all";
      resultFilter = "all";
      closeDialog();
      render();
      scrollTo(0, 0);
      break;
    case "lang":
      filipino = !filipino;
      save("fil", filipino);
      document.documentElement.lang = filipino ? "fil" : "en";
      render();
      break;
    case "mode":
      mapMode = v;
      save("mapMode", v);
      render();
      break;
    case "zones":
      modal(
        k,
        T("Greater Lagro", "Greater Lagro"),
        '<p class="muted">' +
          T(
            "Quezon City · Select a zone for details.",
            "Lungsod Quezon · Pumili ng sona.",
          ) +
          "</p>" +
          zoneRows() +
          btn(
            "expand",
            icon("map") + T("View map", "Tingnan ang mapa"),
            "soft",
          ),
      );
      break;
    case "zone":
      zoneDialog(v);
      break;
    case "setzone":
      if (!auth) {
        demo.user.zone = v;
        data = advanceDemo();
        closeDialog();
        render();
        notify(label(v));
      }
      break;
    case "expand":
      modal(
        k,
        T("Greater Lagro", "Greater Lagro"),
        svgMap(true) +
          zoneRows() +
          note(
            T(
              "Simplified study zones. Boundaries and streets are illustrative.",
              "Payak na mga sona. Mga halimbawang kalye at hangganan lang.",
            ),
          ),
      );
      break;
    case "event":
      eventDialog(v);
      break;
    case "demo":
      if (!auth) demoDialog();
      break;
    case "sim":
      if (!auth) simulate(v);
      break;
    case "report":
      reportDialog();
      break;
    case "retry":
      await sync();
      if (offline) notify(T("Still offline", "Hindi pa nakakonekta"));
      break;
    case "choose":
      chosen = v;
      chosenAt = currentTime();
      dlg.querySelectorAll(".option").forEach((o) => {
        o.classList.toggle("active", o.dataset.go === action);
        o.setAttribute("aria-pressed", o.dataset.go === action);
      });
      dlg.querySelector('[data-go="send"]').disabled = false;
      document.querySelector("#error").textContent = "";
      break;
    case "send":
      if (!chosen || currentTime() - chosenAt > 60) {
        notify(T("Check the flow and select again.", "Suriin at pumili ulit."));
        return;
      }
      await act(async () => {
        if (auth)
          updateState(
            await api("report", { flow: chosen, observed: chosenAt }),
          );
        else {
          const z = homeZone();
          demo.v[z] = demo.v[z].filter((r) => r.id !== "me");
          demo.v[z].push({ id: "me", stamp: ts(), flow: chosen });
          data = advanceDemo(z);
        }
        closeDialog();
        render();
        notify(
          (!auth ? "Demo · " : "") +
            T("Report saved · ", "Naitala · ") +
            label(chosen),
        );
      });
      break;
    case "toggle":
      await act(async () => {
        const on = !data.user.alerts;
        if (auth) {
          updateState(await api("alerts", { enabled: on }));
          if (on && window.AndroidHost) AndroidHost.permission();
        } else {
          demo.user.alerts = on ? ts() : 0;
          data = advanceDemo();
        }
        render();
        notify(
          on
            ? T("Restoration alerts on", "Bukas ang abiso")
            : T("Restoration alerts off", "Nakasara ang abiso"),
        );
      });
      break;
    case "about":
      about();
      break;
    case "privacy":
      modal(
        k,
        T("Privacy and data", "Pagkapribado at datos"),
        '<p class="details">' +
          T(
            "The demo stores sample data on your device. Reset it in Demo controls. In a pilot, the server receives your assigned identifier, zone, report and timestamp. The app does not ask for GPS or your exact address.",
            "Nasa device lang ang datos ng demo. Sa pilot, matatanggap ng server ang ID, sona, ulat at oras. Hindi hihingin ang GPS o eksaktong tirahan.",
          ) +
          '</p><p class="details">' +
          T(
            "Your access code and last synced view stay on this device until you disconnect. Only sign in on a private device. Contact your study coordinator to correct or remove pilot records.",
            "Nasa device ang code at huling datos hanggang sa pagdiskonekta. Makipag-ugnayan sa tagapamahala para baguhin o alisin ang datos.",
          ) +
          "</p>" +
          btn("close", T("Done", "Tapos"), "soft"),
      );
      break;
    case "connection":
      connection();
      break;
    case "logout":
      if (!busy) logout();
      else notify(T("Syncing. Try again shortly.", "Sandali lang."));
      break;
    case "join":
      await act(async () => {
        const session = {
          url: safeUrl(document.querySelector("#url").value.trim()),
          code: document.querySelector("#code").value.trim(),
        };
        const s = await api("state", null, session);
        if (!dlg.open || sheetInfo !== "connection") return;
        if (
          !s?.user ||
          !["admin", "reporter", "observer"].includes(s.user.role) ||
          !zones.includes(s.user.zone)
        )
          throw Error();
        auth = session;
        save("auth", session);
        firstLoad = true;
        updateState(s);
        closeDialog();
        page = "home";
        render();
        scrollTo(0, 0);
      });
      break;
    case "close":
      closeDialog();
      break;
    default:
      if (auth && data.user.role === "admin") await control(k, v);
  }
}
async function control(k, id) {
  if (k === "invite")
    modal(
      k,
      T("Create access code", "Gumawa ng code"),
      "<label>" +
        T("Zone", "Sona") +
        select("area", zones, "A", "Zone") +
        "</label><label>" +
        T("Role", "Gampanin") +
        select("role", ["reporter", "observer"], "reporter", "Role") +
        "</label>" +
        btn("create", T("Create code", "Gumawa ng code"), "solid"),
    );
  if (k === "create")
    await act(async () => {
      const item = await api("invite", {
        zone: document.querySelector("#area").value,
        role: document.querySelector("#role").value,
      });
      modal(
        "code",
        T("Save this private code", "Itago ang pribadong code"),
        "<p>" +
          label(item.zone) +
          " · " +
          label(item.role) +
          " · " +
          esc(item.id.slice(0, 8)) +
          '</p><p class="code">' +
          esc(item.code) +
          "</p>" +
          note(
            T(
              "Shown once. Give this code privately to one household.",
              "Minsan lang ipapakita. Para sa isang sambahayan lamang.",
            ),
          ) +
          btn("close", T("Done", "Tapos"), "soft"),
      );
      updateState(await api("state"));
      render();
    });
  if (k === "disable" || k === "remove")
    modal(
      k,
      k === "disable"
        ? T("Disable this code?", "I-deactivate ang code?")
        : T("Exclude this report?", "Alisin ang ulat?"),
      "<label>" +
        T("Reason (no personal details)", "Dahilan") +
        '<input id="reason" maxlength="150"></label>' +
        btn("confirm-" + k + ":" + id, T("Confirm", "Kumpirmahin"), "danger") +
        btn("close", T("Cancel", "Kanselahin"), "soft"),
    );
  if (k.startsWith("confirm-") || k === "snapshot")
    await act(async () => {
      const reason = document.querySelector("#reason")?.value.trim() || "";
      if (k !== "snapshot" && reason.length < 3) {
        notify(T("Enter a reason.", "Magbigay ng dahilan."));
        return;
      }
      updateState(
        await api("manage", {
          action: k.replace("confirm-", ""),
          id: id || "",
          reason,
        }),
      );
      closeDialog();
      render();
      notify(T("Saved", "Naitala"));
    });
  if (k === "export")
    await act(async () => {
      const text = JSON.stringify(await api("export"), null, 2);
      if (window.AndroidHost) AndroidHost.exportData(text);
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([text], { type: "application/json" }),
        );
        a.download = "watr-results.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-go]");
  if (b) handle(b.dataset.go);
  else if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      e.clientY < r.top ||
      e.clientY > r.bottom ||
      e.clientX < r.left ||
      e.clientX > r.right
    )
      closeDialog();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "zoneFilter") zoneFilter = e.target.value;
  else if (e.target.id === "resultFilter") resultFilter = e.target.value;
  else return;
  render();
});
window.appBack = () => {
  if (dlg.open) {
    closeDialog();
    return true;
  }
  if (page !== "home") {
    handle("go:home");
    return true;
  }
  return false;
};
document.documentElement.lang = filipino ? "fil" : "en";
if (!auth) data = advanceDemo();
else {
  offline = true;
  offset = 0;
}
render();
if (auth) sync();
setInterval(sync, 10000);
window.addEventListener("online", sync);
window.addEventListener("offline", () => {
  if (auth) {
    offline = true;
    render();
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) sync();
});
