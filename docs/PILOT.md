# Pilot exercise

For a class presentation, one laptop and separate browser profiles are sufficient. The standalone preview is a simulation. The checklist below uses the FastAPI pilot. Use the local address from the launcher or a team-operated HTTPS server.

## Short demonstration

| Participant | Action | What the panel should see |
| --- | --- | --- |
| Coordinator | Create three Zone A household codes, one Zone B code and one observer code. | Each participant gets a separate code. Share the private codes individually. |
| Household A1 | Enable alerts. Report no flow twice. | Only one vote counts. |
| Household A2 | Report no flow. | Zone A still has insufficient reports. |
| Household B1 | Report normal flow. | Zone B does not contribute to Zone A. |
| Household A3 | Report no flow. | A Zone A interruption opens. |
| Observer | Submit a private tap check. | This check has no effect on the map. |
| Household A1 | Change the report to normal. | The map shows mixed reports. |
| Households A2 and A3 | Change both reports to normal. | A single restoration appears in A1’s inbox. Repeating the last report cannot create another. |
| Coordinator | Capture a snapshot, then export the results. | The export contains a time-stamped zone summary. One observer alone cannot produce a reference majority. |

## Field trial worksheet

The proposed field study pairs 12 reporting households and three observers per zone. Use one private code per household. Record the first eight characters of the displayed identifier in the restricted enrollment list. Keep names and contact details outside the app. Before actual use, review the study design, secure the server and confirm the illustrated zones with the community.

1. Schedule a morning and evening round in each of three weeks. Ask reporters to submit during the ten minutes leading up to each round. Capture one coordinator snapshot at the agreed time. Each snapshot covers both zones.
2. Observers use their own form within two minutes on either side of the snapshot. Keep their view separate. Wait until the window ends to export.
3. Use the JSON file’s **comparisons** array. Each row has a zone, a timestamp, the app state, vote count, the count of observer responses, and a reference condition. The latest check per observer counts. Two matching observers are required. Mixed and insufficient app states do not count as a clear label.
4. **Map coverage** equals the number of scheduled zone checks with a clear label divided by the twelve planned checks. Mark absent snapshots as missing. Keep practice snapshots separate from the study schedule.
5. **Field agreement** equals exact flow matches divided by checks with both a clear app label and a conclusive observer reference. If fewer than eight are comparable, mark this result inconclusive. If no interruption occurs, leave field restoration performance untested.
6. **Alert checks** use the separate five-minute response windows shown in the export. The system shows a neutral observer prompt only when the observer view is open. Include unobserved alerts in the report on missing evidence. The automated tests demonstrate rule behavior, not field accuracy or delivery speed.

All exported timestamps are Unix seconds. In a spreadsheet, convert a timestamp in A2 to Philippine time with `=DATE(1970,1,1)+A2/86400+8/24`, then format the cell as date and time.

## Before inviting participants

Use an approved consent procedure, a trusted HTTPS endpoint and a private database. Test the coordinator’s ability to disable a code. Confirm which person will handle withdrawals, backups, incident reporting and removal of pilot records. Disabling a code blocks future access and removes its vote from current counts. It does not erase historical data. For a classroom reset, stop the server, preserve any needed exports, and start with a new classroom database file.
