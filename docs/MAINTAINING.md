# Maintaining PowerTasks

## Release

1. Raise `version` in `extension/manifest.json` and add the changes to `CHANGELOG.md`, in a pull request.
2. After merging, tag that commit `v<version>` and push the tag. The release workflow tests, builds both zips and publishes a GitHub release.
3. The same workflow then submits to each store whose keys are repository secrets, and skips the rest: `EDGE_CLIENT_ID` and `EDGE_API_KEY` (Partner Center, Publish API; the key expires, so renew it there), `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (addons.mozilla.org, Developer Hub, API keys), `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` and `CWS_REFRESH_TOKEN` (a Google OAuth client with the Chrome Web Store API, scope `chromewebstore`). A skipped store gets the zip by hand. Listing text and pictures are always edited in the stores' dashboards, and stores review each upload, which takes from hours to weeks.

Each store runs independently. A deferred warning means the job did not submit the package. Check for an existing review, a staged Chrome version or a version already published. Check the store dashboard before retrying. Chrome reports pending reviews before upload. Edge may accept the draft package first and defer publication afterward. Leave the existing review in place. Check for an active retry and confirm the intended version is still missing. A green run alone does not confirm store acceptance.

For scheduled retries, pin the intended version with `gh workflow run release.yml --ref main -f store=Chrome -f expected_tag=v0.11.1` (replace the store and version as needed). The workflow stops if the latest release has changed. Check the job summary for deferrals.
After a refusal, check the dashboard first. To retry the latest published package, choose Actions, Release, Run workflow on main and select one store, or run `gh workflow run release.yml --ref main -f store=Edge` (also accepts Chrome or Firefox). Check the latest release version first. Avoid rerunning the whole workflow because it resubmits accepted versions. Older runs still use the original workflow.

`python3 -I scripts/package.py` builds the same zips locally, from the last commit.

## Words and languages

- A sentence the extension shows goes into `extension/shared/i18n/en.js` and then into every other catalogue; `npm test` fails on a missing key, a changed `{placeholder}` or a key nothing uses.
- A new language needs its catalogue, a line in `shared/i18n/index.js` and `extension/_locales/<code>/messages.json` (description and shortcut names, which follow the browser, not the setting). Check that `resolveLocale` picks it for its regional variants, such as `pt-PT`.
- Keep wording a person has corrected: never regenerate a whole catalogue over it.

## Before changing these

- **Permissions** (`manifest.json`): a new one can switch the extension off in Chrome until the user accepts, and Firefox does not ask about new site access. The sign-in server is deliberately not listed, so it can move without asking users.
- **Saved data**: settings and task copies outlive updates. A changed shape needs a migration in the `onInstalled` handler; `test/settings.test.mjs` holds an old save that must keep loading.
- **Minimum browser versions**: raising them leaves people on older browsers without updates.

## A new store or extension id
Check the public listing before adding its installed id to `extension/pages/settings/review.js`. For Firefox, verify the rating link after approval. Check both stores in Edge because it can install from either one.

Each store assigns its own id, and sign-in works only for registered addresses. Add `https://<id>.chromiumapp.org/` (or Firefox's loopback address shown under Advanced) to `ALLOWED_REDIRECTS` on the sign-in server, then deploy the server again. Chrome and Edge sign in through `https://powertasks.app/oauth/callback`, which must be both in `ALLOWED_REDIRECTS` and on the Google client; it hands the answer only to listed ids. Versions before 0.5.0 also need their own address on the Google client.

## Sign-in server

Build it with `python3 -I server/bundle.py <name> <contact address> <folder>/_worker.js` and deploy that folder to the Cloudflare Pages project `powertasks`. The repository does not show which version is live, so deploy after every merged change to `server/`.
The home page, privacy policy and terms share the fonts, logo and base styles in `server/brand.js` and `server/base.css`. The reading pages (privacy, terms and uninstalled) use `server/legal.css`. Styling alone leaves the policy dates unchanged.

When you change the terms or the privacy policy, raise `UPDATED` in `server/legal.js`. If the change to the terms matters to users, raise `TERMS` in `extension/shared/terms.js` to the same day too and release: everyone signed in sees a note once.

When Mozilla approves the Firefox listing, set `FIREFOX_IS_LIVE` in `server/home/stores.js`: the button and the Firefox logo on the home page then link to it. The oldest browser versions in `server/home/store-button.js` follow `extension/manifest.json`. The line on the home page about Google Tasks and Drive stays visible, because Google's review asks for it. The browser logos keep their own colours, as their makers ask; their source's licence is beside them in `server/home/logos`. The home page's fonts are cut to Latin letters, with the Central European and Turkish ones; other scripts use the system font. Their licences are beside them in `server/home/fonts`.

Each language has its own address (`/hr/terms-of-use`), and its words and legal texts live in `server/locales/<code>.json`. English stays in the source. `npm test` fails when a translation misses a word, a heading or a link, so change all of them with the English. A legal page's translation says that the English version counts.

## Look now and then

- Google Calendar's page is not a public interface. After Google redesigns it, check colouring; selectors are in `extension/shared/calendar-format.js`.
- The nightly script repeats the moving rules of `extension/shared/move-plan.js` and `repeat-plan.js`, `extension/background/move-read.js`, `move-checks.js` and `mover.js`; change both sides.
- Read store policy emails. Keep two-step sign-in and recovery codes for the Google, Mozilla and Microsoft accounts.
- Moving, and giving dated tasks another day, use Google's Tasks MCP server, which has a daily request limit for the whole app. Check its use in Google Cloud as the number of users grows.

## Search and sharing

Keep the public pages in the sitemap and keep old policy links redirecting directly to the new addresses. Check the deployed sitemap, robots file, page titles, descriptions, canonical addresses and share image after a site change. The uninstall page stays out of search. Use Google Search Console and Bing Webmaster Tools to inspect the live addresses.

For a feature change, compare the shipped version in each store with the tour, settings, listing copy, screenshots, project and profile descriptions. Check public pages after publishing. A package upload does not update dashboard copy or images.

The reading pages run the home page task backdrop through `server/reading.js`. Keep the text readable without scripts and the backdrop still when reduced motion is on.

### Open Calendar tabs

The scripting permission runs the packaged loader on already open Google Calendar tabs after installation or update. It adds no site or Google account access. Use that explanation in store permission forms. The manifest still handles new pages. The loader checks the origin again after navigation and starts once per extension context.

When upgrading from 0.10.0, interrupt the first worker read and check that the new controls appear after six seconds in a visible tab. The old script can leave a pair of styles before its cleanup timer starts. Leave repositioned Calendar events to the old script. If it never starts cleanup, save edits and reload that tab once. Only the old script knows the original positions.

Test installation and two consecutive updates with Calendar open, including a background tab and an unsaved Google task. Check that the page stays put, one set of controls remains, and changing a colour still works after restarting the background worker. Check permission prompts on Chromium and Firefox before submission.
