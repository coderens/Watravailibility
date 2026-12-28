# Watravailibility

An Android pilot application for neighborhood water availability reporting in Greater Lagro, Quezon City. It works in English and Filipino. The packaged Android app opens in demo mode and can connect to a team-operated pilot server.

<img src="docs/overview.png" width="240" alt="Overview with an illustrated, two-zone map"> <img src="docs/report.png" width="240" alt="Four choices in the tap report sheet"> <img src="docs/history.png" width="240" alt="History with zone and outcome filters">

## Try it in one minute

1. On Android 9 or later, use the supplied test APK with an updated Android System WebView. For a browser demo, open [the self-contained preview](android/app/src/main/assets/index.html) in a current browser. Some file viewers block JavaScript, so use a browser rather than a document viewer.
2. Tap **Report water flow** and select the condition at the tap. In demo mode a report that disagrees with the sample households produces **Mixed reports**. The simulator stores its state on your device.
3. Open **Demo** and choose **Simulate an outage**. Return to **Demo** and choose **Simulate recovery**. In **Alerts**, open the new message. In **History**, inspect the incident. A quick demonstration may show a duration of 0m because elapsed time rounds to minutes.
4. Select **Zone B** on the map and choose **Use this demo zone**. Switch between the map and list or tap **EN** to change to Filipino. **Demo → Reset all sample data** restores the original example. Normal demo activity periodically renews fictional neighbor reports until you select a manual scenario.
5. A demo scenario replaces all active votes for the selected zone. Demo alerts remain in the simulated inbox. Nothing is sent to a utility.

The map is a schematic illustration. The two zone names are placeholders for a study area. Confirm the reporting boundaries with residents before fieldwork. Reports describe visible tap flow. They cannot measure physical pressure, test water safety or confirm service at every address.

## Run a local multi-user demonstration

Python 3.11 or 3.12 is recommended. The launcher uses a private SQLite file and listens only on the same computer.

**Windows:** Extract the folder. Run **Start-Windows.cmd**. Initial setup needs internet access to install Python packages. The command window prints a fresh coordinator code for each run. Keep it private.

**macOS or Linux:** In the project directory, run the following commands.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-local.txt
python start_local.py
```

Open the address printed by the launcher and use **Demo → Connect to pilot**. Leave the prefilled local server address in place and enter the coordinator code. The server serves the same interface bundled with the APK. To run a classroom exercise, use a separate browser profile per participant. Tabs in one profile share a login.

1. Choose **Invite**. Create three Zone A household codes and one observer code. Copy each code immediately. The coordinator sees the identifier again, but the code itself appears only once.
2. In each separate browser profile, open the same local address, select **Demo → Connect to pilot** and enter that profile’s code. Enable restoration alerts for at least one household.
3. Submit **No flow** from each household. With the third matching report, an interruption opens. Have each household replace its vote with **Normal flow**. One restoration notice should appear for each subscriber. Leave the reporting page visible during a timing test.
4. In the observer profile, record a check. The observer sees only their own check history and a neutral request when applicable. Observer checks never determine the map.
5. In the coordinator profile use **Save snapshot** at the scheduled time. **Export results** produces JSON with grouped observations, incident times, scheduled comparisons and alert checks. Protect these files. For a real study, suppress small groups in any public release.
6. **Settings → Pilot connection → Disconnect** clears the local pilot session. Stop the server with Ctrl+C. Household codes remain valid across restarts unless disabled. The local coordinator code rotates when the launcher restarts.

## Use multiple devices

The APK requires a trusted HTTPS server for shared mode. The local classroom address is only for the browser on the host computer. No server, utility account, user database or cloud credentials are preconfigured.

1. Run the FastAPI service behind HTTPS at the root of a private pilot domain. Install `requirements.txt` and use a persistent filesystem or a dedicated PostgreSQL database. A Dockerfile is included.
2. Set `ADMIN_CODE` privately to a random value, for example the output of `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Keep it out of source control. The server will rotate its environment-managed coordinator credential on restart if the value changes. Without this variable, use `python -m backend.main admin` once to create a persistent coordinator with a one-time code.
3. Set `DATABASE_URL` to a private SQLite file path or a PostgreSQL connection URI. For a managed database, use the provider’s TLS connection string. The database role needs permission to create and use the private schema `watr_private`. Never expose that schema through a public data API. No database credentials belong in the APK.
4. Start a single service process with `python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log` behind the HTTPS proxy. With Docker, forward the private app port to the proxy and persist `/var/lib/watr` if using SQLite. Configure rate limits at the proxy. Keep credentials and authorization headers out of logs.
5. In **Demo → Connect to pilot**, enter the root HTTPS address and the private code. Use coordinator access only on a trusted private device. On Android, allow notifications after opting in to restoration alerts. In a browser, use the app served by the same HTTPS origin as the API. A downloaded standalone HTML file runs only the local demo.

## Rules and limitations

- One valid vote per participating household. The server uses submission time, rejects stale forms and excludes votes at 15 minutes. A household must observe its assigned zone. A code is a bearer credential, so assign only one per household.
- Fewer than three votes means insufficient reports. Three or more current votes must all agree. Otherwise the map shows mixed reports. The server checks expiry on reads and every ten seconds.
- A no-flow consensus opens an incident. A fresh normal vote plus a normal consensus within six hours closes it and creates one inbox item for each opted-in household in the zone. Expiration alone cannot send an alert. Unresolved events close at six hours.
- Browser and Android foreground views refresh about every ten seconds when visible with no dialog open. Pulling up a dialog can delay the next refresh. The in-app inbox is authoritative. The APK uses Android JobScheduler for periodic, best-effort background refresh. Android controls timing. It may delay notices or skip older ones, especially after force-stop or reboot. Open the app again after reboot. There is no Firebase push service in this build.
- Observer requests show in the open observer view for up to five minutes after a qualifying restoration, at most once per zone per local day, from 7 a.m. to before 8 p.m. Philippine time. Scheduled rounds must be coordinated manually. The live trial, notification delivery targets and household accuracy remain to be evaluated.
- Pilot state and the access code stay in the app’s private storage until disconnect. The server stores code digests, reporting zone, coded reports, observer records, subscription state, inbox messages and administrative actions. It does not request GPS coordinates or names. There is no automated retention policy. Before enrolling real residents, obtain the relevant approvals and consent, agree on a retention period, and arrange restricted backups and deletion of study records. Use synthetic data for demonstrations.
- The APK is signed for testing. The package does not include a signing key. A team-owned release key and a separately built Android App Bundle are necessary for publication. Uninstall the test build before installing your own build under a different key. Local demo data will be lost.

## Code and tests

The interface uses an Android Java WebView with bundled HTML, CSS and JavaScript. It shares the same interface with the browser to support classroom testing. The Python FastAPI backend supports SQLite and PostgreSQL. The design differs from the proposal’s Flutter and Firebase implementation.

| Path | Purpose |
|---|---|
| `web/art.js` | Original vector illustrations, icons and schematic map |
| `web/state.js` | Demo simulator, localization, API and local storage |
| `web/view.js` and `web/actions.js` | Screens, dialogs, roles and interaction handlers |
| `backend/main.py` | Authenticated API, expiry, incidents, observations and export |
| `android/app/src/main/java` | Local Android host, background refresh and file export |
| `tests/test_pilot.py` | Twenty automated checks including all twelve proposed scenarios |
| `tests/browser_check.py` | Multi-profile browser exercise using a temporary database |

After changing the web source, run `python build.py` to rebuild the self-contained asset. Open the **android** folder in Android Studio with SDK 36, JDK 17 and Gradle 8.11.1. Sync the project, then build the debug APK. Use a recent Android System WebView.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python -m pip install playwright
python -m playwright install chromium
python tests/browser_check.py
```

The tests use temporary databases. Plus Jakarta Sans is bundled under the SIL Open Font License in `web/FONT-LICENSE.txt`.

For a short defense demonstration and a field-trial worksheet, see [Pilot exercise](docs/PILOT.md).
