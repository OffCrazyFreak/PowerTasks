# PowerTasks (for Google Calendar)

**Colour Google Tasks by list in Google Calendar. Set priorities, search across lists and move unfinished tasks to today with a preview and Undo.**

[Get the free browser extension](https://powertasks.app/)

[![CI](https://github.com/OffCrazyFreak/PowerTasks/actions/workflows/ci.yml/badge.svg)](https://github.com/OffCrazyFreak/PowerTasks/actions/workflows/ci.yml) [![License: BUSL 1.1](https://img.shields.io/badge/License-BUSL%201.1-blue.svg)](LICENSE) ![Chrome 140+](https://img.shields.io/badge/Chrome%20%26%20Edge-140%2B-4285f4) ![Firefox 142+](https://img.shields.io/badge/Firefox%20%26%20Zen-142%2B-ff7139)

## Description

PowerTasks colours Google Tasks by list inside Google Calendar, so you can tell work, studies and hobbies apart. A toolbar menu and side panel help you find tasks, check deadlines and edit several at once.

It is a browser extension with no dependencies and no build step, plus a small sign-in server. The code is source-available under BUSL-1.1. PowerTasks is not made or endorsed by Google.

<p align="center">
  <a href="https://powertasks.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/demo/powertasks-dark.svg">
      <img src="docs/demo/powertasks-light.svg" alt="PowerTasks in Google Calendar: tasks take the colour of their list, unfinished ones move to today, priorities and late flags appear, and a task is added from a web page" width="100%">
    </picture>
  </a>
</p>

## Features

- **List colours**: each task list gets its own colour, and you can hide a list.
- **Move to today**: move unfinished tasks by hand with a preview, or once a day, and Undo takes it back.
- **Priorities and deadlines**: four priority levels, deadline tags, deadlines you can drag to another day and a colour per task.
- **Today, search and Select**: late and due tasks from every list, with bulk changes.
- **Add from any page**: right-click a page, link or selected text.
- **Side panel**: your tasks beside any website.
- **Your way**: task styles, hiding, progress, sync and backup, keyboard shortcuts.
- **16 languages**, in light and dark.

The [guide](docs/GUIDE.md) explains each one, including your own Google client and moving tasks with the computer off.

## Visuals

<p align="center">
  <img width="49%" src="docs/screenshots/1-list-colours.png" alt="A week of tasks, each in the colour of its list: Work, Studies, Home and Hobbies">
  <img width="49%" src="docs/screenshots/2-move-to-today.png" alt="Five unfinished tasks moved to today, with an Undo button">
</p>

<p align="center">
  <img width="49%" src="docs/screenshots/3-priorities.png" alt="Today's tasks sorted from Urgent to Low, each with its priority bars">
  <img width="49%" src="docs/screenshots/4-deadlines.png" alt="Two tasks with red tags saying they are three days and one day past their deadline">
</p>

<p align="center">
  <img width="49%" src="docs/screenshots/5-today-and-search.png" alt="The toolbar menu finding two tasks for the word plan">
  <img width="49%" src="docs/screenshots/6-add-from-any-page.png" alt="Selected text on a page added as a task for today">
</p>

<p align="center">
  <img width="49%" src="docs/screenshots/7-side-panel.png" alt="The side panel listing today's tasks beside a recipe">
  <img width="49%" src="docs/screenshots/8-task-looks.png" alt="The task style setting on Outline, beside outlined tasks">
</p>

<p align="center">
  <img width="100%" src="docs/screenshots/move-to-today.gif" alt="A week before and after unfinished tasks move to today">
  <img src="docs/screenshots/long-names.gif" alt="A long task name scrolling inside its day column">
</p>

## Install

- **Chrome, Brave, Vivaldi, Opera**: [Chrome Web Store](https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod).
- **Edge**: [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hnebejfhdmbknnllnhlhfikfhncopilj).
- **Firefox and Zen** (142 or newer): the listing is in review. Until then, open `about:debugging`, "This Firefox", "Load Temporary Add-on", and pick `extension/manifest.json` from a clone of this repository. It stays until the browser closes.

Then press "Connect Google Tasks" in the toolbar menu and allow Google Tasks access. PowerTasks starts in open Calendar tabs when installed or updated. If a tab still has no colours after a few seconds, save any edits and reload it once. Until Google has verified the app, sign-in shows a "Google hasn't verified this app" screen and only 100 people can use it.

## Privacy

Your tasks stay in your browser's extension storage and travel only between your browser and Google. Calendar's page scripts never receive task titles. With one-click sign-in, sign-in requests pass through our server, which adds the app's secret and stores nothing. The extension has no analytics or ads; the website counts visits without cookies, outside the EEA, the UK and Switzerland. See the [privacy policy](https://powertasks.app/privacy-policy) and [terms](https://powertasks.app/terms-of-use).

## Documentation

- [Guide](docs/GUIDE.md): every feature and optional setup
- [How it works](docs/HOW-IT-WORKS.md): parts of the code and the sign-in server
- [Maintaining](docs/MAINTAINING.md): releases and upkeep
- [Changelog](CHANGELOG.md)

## Development

```sh
npm test                                  # all tests
npx web-ext lint --source-dir extension   # Firefox checks
python3 -I scripts/package.py             # store zips in dist/, from the last commit
python3 design/icon.py                    # redraw the icons (needs Pillow)
python3 design/demo.py                    # redraw the animation above (needs fonttools and brotli)
```

A local Google client can also be set with `python3 -I scripts/make-config.py <downloaded client file>`. Releases and upkeep are in [docs/MAINTAINING.md](docs/MAINTAINING.md), changes in [CHANGELOG.md](CHANGELOG.md).

## Contributing

Issues and pull requests are welcome; read [contributing](.github/CONTRIBUTING.md) first. Report security problems [privately](.github/SECURITY.md). For anything else, write to contact@powertasks.app.

## Support

If PowerTasks saves you time, you can support its development on Ko-fi. PowerTasks stays free either way.

[![Support PowerTasks on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/jakovjakovac)

## Attribution

**Created by: Jakov Jakovac**

## Licence

Business Source License 1.1, see [LICENSE](LICENSE): you may use it to organise your own tasks; the licence does not allow selling it or other production use. Each version turns into GPL-3.0-or-later after four years.

## Disclaimer

PowerTasks is a free hobby project, provided "as is", without warranty. It can change and delete your tasks. As far as the law allows, the author is not liable for loss from using it or its source code; this does not cover intent, gross negligence or anything else the law does not let us exclude. See the [terms](https://powertasks.app/terms-of-use).
