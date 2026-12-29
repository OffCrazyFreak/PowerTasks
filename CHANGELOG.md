# Changelog

## 0.16.0

- Drag a deadline to another day in Google Calendar to change it, with Undo. Google Calendar on its own refuses to move deadlines.

## 0.15.0

- Settings, under More, and the website have a link to support PowerTasks on Ko-fi.

## 0.14.0

- The New task window, opened by right-click or from the toolbar menu, now has a deadline and a colour, and its list and priority menus match the task editor in Calendar. It follows the "Priority and deadline on a task" and "Own colour for a single task" settings.
- Every menu, colour picker and date field now looks the same: in Calendar, the New task window, the toolbar menu, the side panel and Settings, in light and dark.
- Calendar's warnings, the "Move to today" button and the long-name label follow the light and dark theme.

## 0.13.0

- The task's details card in Calendar shows only what is set. Priority, colour and deadline are changed when you edit the task, in dropdowns that look like Google's.
- A new colour, priority or list shows on the task at once. It is kept when you press Save and dropped when you close the window.
- The list dropdown shows each list's colour.
- A repeating task's other copies keep their list colour after you delete the one Google hands out, if PowerTasks had coloured them before.

## 0.12.0

- PowerTasks speaks 16 languages: English, German, French, Spanish, Portuguese (Brazil), Japanese, Russian, Polish, Italian, Simplified and Traditional Chinese, Dutch, Turkish, Indonesian, Korean and Croatian. It follows your browser's language, and Settings > More lets you pick another.
- Google Calendar in French, Portuguese, Polish, Chinese, Dutch, Turkish or Indonesian no longer shows a second deadline field, and hiding past events and matching tasks by name work in more Calendar languages.
- powertasks.app, its terms and privacy policy are in the same 16 languages, and the extension's links open the matching one.

## 0.11.2

- The Side panel button in the toolbar menu now works in Opera.
- Undo now puts a restarted repeating task back on its old day. Before, it stayed on today without any message.
- Click a dated task in the toolbar menu or side panel to open it on its day in Google Calendar. A task without a date still opens in Google Tasks.
- The toolbar menu scrolls inside its own card, with one thin scroll bar.

## 0.11.1

- When you drag a task in Calendar, the red badge now counts days from the deadline to the scheduled date. Moving the task to its deadline or earlier clears the badge.
- A task moved from Tuesday to Thursday and then Friday keeps ↩ Tue. Moving it back to Tuesday or earlier clears the label. Open Calendar tabs update when the original day changes.
- Renaming a task clears outdated colour matches. The deadline preview in Settings shows the late badge again.
- Undo stops if Google drops a task’s time, even if saving the move history fails.

## 0.11.0

- Alt+Shift+O opens PowerTasks and Alt+Shift+L toggles colours. H and M still reveal hidden items and move unfinished tasks with Alt+Shift. Settings shows the keys your browser assigned and explains when to use a Google Cloud client of your own.
- PowerTasks now tries to apply updates to open Google Calendar tabs without reloading the page. If controls don’t appear, save any edits and reload that tab once. The new scripting permission lets it run on those tabs.
- In the toolbar and side panel, click a task name to open its Google link or a list name to change whether unfinished tasks move. Click a dot to change a list colour or, with single-task colours enabled, a task colour.
- In Calendar, Save stays below the task controls. The editor uses Google's deadline field when available and opens a full-width colour palette.
- A moved task can show its original day beside a late deadline in Calendar and in the extension's task list. Move history is local to the browser that moved it.
- Settings, the toolbar, the side panel and New task now use Calendar-style colours in light and dark mode.
- PowerTasks now uses a purple layered checkmark in the browser toolbar and on the website.
- The coloured stripes on “Due:” entries and priority tasks follow the rounded corners again. Task names stay in the same position.

## 0.10.0

- In Settings under More, use Write a review to open the store you installed PowerTasks from. This works for Chrome Web Store and Microsoft Edge Add-ons installs.
- The extension links directly to the new privacy policy and terms of use addresses. The store summary now mentions priorities and search.

## 0.9.0

- Restarting a repeating task keeps its priority and own colour.
- Choosing to restart repeating tasks asks first, and so does importing settings that switch on restarting or the daily move.
- Deleting a task that was assigned in Google Docs or Chat says it will be deleted there too.
- A note in the toolbar menu says when the terms of use have changed, and the terms are linked beside the Google Drive sync switch.
- Settings for the new features: how a priority shows (bars, edge or off), priority and deadline on a task, the Calendar move button, right-click add, the side panel button and the tab the menu opens on.
- A task with priority bars no longer also shows where it started, unless you switch that on.

## 0.8.0

- Four priority levels on tasks, shown as bars in Calendar, and deadlines set from a task's details.
- The toolbar menu opens on late and due tasks, searches all lists and changes several tasks at once, also as a side panel.
- Right-click "Add to Google Tasks", and a "Move to today" button in Calendar's top bar.

## 0.7.0

- Overdue repeating tasks now move to today too: by default only the missed copy. Settings can restart the repeat from today (Google removes its earlier copies) or leave them.
- Cut-off lines in week and day event blocks scroll and show a tooltip too.
- Settings show what pointing at a long name does, and the long-name example scrolls again.

## 0.6.0

- The optional nightly script uses Google's address for unattended scripts, sends your time zone, stays within the write limit, and its setup is shorter.
- Long names of events and birthdays scroll and fade like task names.
- A redesigned settings page: wider, one part at a time, with live examples, options that open under their switch and gentle animation. "Show everything" moved to the toolbar menu.
- Fixed: crossing out finished names now works without fading them.
- Fixed: long names did not scroll or show their tooltip in month view.
- Hidden tasks and events no longer leave gaps.
- Names that do not fit show a tooltip, scroll more calmly and fade on both sides.
- Fixed: text on finished and "Due:" entries was pushed to the right, and the colour row showed up in the delete box.
- Fixed: late tasks had no mark in Schedule view, and finished names were too faint to read.
- The "↩" label is easier to read, switches that are off are easier to see, and dates read 2026-12-24 14:05.
- The toolbar menu fits its notes better and says when there are no lists or colours are off; settings errors stand out and the colour picker closes with Escape.
- Firefox asks before settings sync sends anything, and sync stops if you take that permission back.
- Firefox is told that moving tasks sends task data back to Google ("website content").
- A fuller website with a screenshot, an icon and share previews; the old pages.dev pages forward to powertasks.app.
- Optional settings sync through a hidden folder in your Google Drive, which also works in Opera.
- Finished tasks are counted: today and this week in the toolbar menu, 12 weeks and lists in Settings, with an optional daily goal.
- Moved tasks say "↩ Tue", long names fade out and can scroll (on hover, always or never).
- New switches and choices: late mark style, colour on due entries, strike-through, warnings, keeping today's events and birthdays, showing everything hidden (Alt+Shift+H), skipping weekends and a start hour for moving.
- Switches to move a task's deadline along with it, and to keep an event's end when its start changes, both off at first.
- Switches to hide finished tasks and past events, both off at first.
- A task past its deadline keeps its list colour and shows a red tag with the days, and an outline in Schedule view.
- Calendar's "Due:" entry shows its task's list colour on the left edge.
- Task style shows example tasks that change as you choose.
- The Lists table uses the full width, the "Task colour" row lines up with Calendar's rows, and narrow windows no longer squeeze.
- Disabling or removing PowerTasks cleans up open Calendar tabs, and hidden lists show again.
- A Disconnect button, and a page after removal that says how to take back Google access.
- A task Google refuses is no longer retried all day, Undo says when a time is lost, and a move cut off halfway is checked later.
- A failed move shows on the toolbar button and can be dismissed. The toolbar menu asks Google less often.
- Tasks of another Google account are no longer coloured by a shared title.

## 0.5.0

- The website, terms, privacy policy and sign-in server moved to powertasks.app.

## 0.4.2

- New lists get Google Calendar's colours.
- 13 more colours to choose from.
- Saved tasks are deleted once you remove PowerTasks' access to your Google account.

## 0.4.1

- One task Google refuses no longer stops the others from moving, and a lost task time is always noticed.
- Tasks are read again after an update.
- A warning appears if Google Calendar changes so that tasks can no longer be coloured.
- New lists start with palette colours.
- Settings say how to return to one-click sign-in.

## 0.4.0

First store version: colours by list and by single task, moving unfinished tasks to today with Undo, one-click sign-in or your own Google client.
