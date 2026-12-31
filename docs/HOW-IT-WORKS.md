# How PowerTasks works

The background worker reads Google Tasks (changes only, everything once a day) and keeps them in `chrome.storage.local`, which page scripts cannot read. The content script gets task ids, lists, dates and finished state by message, never titles, and writes one style block for the chips on the page. Chips whose id matches no task are matched by title and day in the background. Google hands out only one copy of a repeating task, so its other copies take the list and colour of a task with the same title, when one list owns that title.

Moving uses Google's Tasks MCP server (`tasksmcp.googleapis.com`), because the Tasks API cannot change a task's day without dropping its time. It has its own task and list ids, so tasks are tied to the stored ones by their web link. Daily moving is off until switched on in settings.

| Folder | Content |
|---|---|
| `extension/background` | sign-in, reading tasks, storage, messages |
| `extension/content` | everything that runs on the Calendar page |
| `extension/shared` | logic without browser state, covered by tests |
| `extension/ui`, `extension/pages` | controls shared by every surface, Calendar included; toolbar menu, New task window and settings |
| `server` | the sign-in server, home page and privacy policy |
| `apps-script` | the optional Google script that moves tasks nightly with the computer off |

Everything that depends on how Calendar labels its page is in `extension/shared/calendar-format.js`, apart from the `[role="dialog"]` checks in `extension/content/details-popup.js`, and the `/agenda` address and watched attribute in `extension/content/main.js`.

Calendar refuses to drag its "Due:" entry, so `extension/content/deadline-drag.js` holds that press back from it, moves a copy, and writes the deadline through the Tasks API; Calendar then redraws the entry by itself.

## Sign-in server

`server/worker.js` is a Cloudflare Pages worker at `powertasks.app`. It serves the home page with its fonts, the terms of use, the privacy policy and the page shown after removal, forwards those pages from `powertasks.pages.dev`, hands Chrome's and Edge's sign-in answer back to the extension (`/oauth/callback`) and adds the app's Google secret to token requests, for people without their own client. It reads `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ALLOWED_REDIRECTS` (comma separated redirect addresses) and stores nothing. `python3 -I server/bundle.py <name> <contact address> <output folder>/_worker.js` builds the single file to deploy; the home page's animated tour is in `server/home`, one file per scene, and needs no build of its own. Anyone can start their own Google sign-in through it under the PowerTasks name, and the user still has to allow it on Google's screen; a flood of requests can use up Cloudflare's free daily limit. `extension/shared/broker.js` points the extension at it; it answers any origin, so the manifest needs no permission for it. A client of your own takes precedence.
