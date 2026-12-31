# PowerTasks guide

Every feature in detail. The [readme](../README.md) has the short version.

The toolbar, side panel, New task window and Settings follow your browser’s light or dark theme. On narrow screens, scroll the Settings tabs sideways to reach all eight sections.

## List colours

Each Google Tasks list gets its own colour, so work, studies and home are told apart at a glance. A list can also be hidden from Calendar.

## Move to today

Unfinished tasks move to today from the toolbar menu, with a preview and Undo, or with Alt+Shift+M. When this browser observes a task move forward, it remembers the first scheduled day. Moving Tuesday to Thursday and then Friday keeps ↩ Tue. Returning to Tuesday or earlier clears it. Calendar shows the new date immediately when it can read the destination and checks Google Tasks after edits. If two quick moves cross the original date, this browser keeps the intermediate date locally for up to a day while it waits for Google to confirm the final date. Check its time after moving it because Google can drop the time.

- **Daily move**: does it once a day while the browser is running, optionally not on weekends or before an hour you pick. Lists can opt out, and tasks older than 30 days (your choice) stay.
- **Repeating tasks**: the overdue copy moves and the repeat keeps its days. You can instead restart the repeat from today, which deletes its earlier copies in Google Tasks for good (Undo cannot bring them back: it moves the task back to its old day, while the repeat keeps its new days from the restart), or leave repeating tasks alone.

## Deadline flags

An unfinished task scheduled after its deadline shows the number of days between the two dates, and Calendar's "Due:" entry takes the list colour.

Drag the "Due:" entry to another day to change the deadline, in week, 4-day, month and schedule views. The task stays on its own day, Undo takes the change back, and Escape cancels a drag.

## Today, search and several at once

The toolbar menu opens on **Today**: late and due tasks from every list, search, and a button to add one. **Select** marks several tasks done, gives them another day or list, or deletes them, with Undo for all but deleting. **Side panel** keeps the same view beside any website.

Click a task name to open it on its day in Google Calendar; a task without a date opens in Google Tasks. With single-task colours enabled, click the coloured dot to choose a colour, type a hex code or return to the list colour. In **Lists**, use the dot to recolour a list, the eye to show or hide it, and the list name to change whether unfinished tasks move.

Right-click a page, a link or selected text and choose **Add to Google Tasks**. The New task window takes a title, notes, list, date, deadline, colour and priority.

## Priorities and deadlines

Edit a task in Calendar (the pencil) to give it a priority (Low, Medium, High, Urgent, shown as bars), a colour from the button beside its list, or a deadline. What you pick shows on the task at once and is kept when you press Save; closing drops it. The details card shows only what is set. PowerTasks supplies a deadline field when it cannot find Calendar’s own. Google Tasks has no priorities, so they are kept by PowerTasks and do not show in Google's own apps. A repeating task cannot have a deadline.

**Priority mark** in settings shows a priority as bars, as a coloured left edge or not at all. A task with bars leaves out the "↩" day it started unless you ask for both.

## Long names

A name that does not fit scrolls under the pointer (or always, or never), and a label shows it in full.

## Make it yours

- **Task style**: solid, faded or outlined, with finished tasks faded and struck through.
- **Task colour**: give a single task its own colour when you add it or edit it in Calendar. The task changes colour at once and keeps it when you press Save. The list dropdown there shows each list's colour.
- **Hiding**: hide finished tasks or past events.
- **Progress**: finished tasks counted over 12 weeks, with an optional daily goal.
- **Sync and backup**: settings synced through a hidden folder in your Google Drive if you switch it on, or exported to a file.
- **Move button**: when something is late, Calendar's top bar offers to move it to today.
- **Only what you use**: the move button, the priority and deadline fields on a task and in the New task window, right-click add and the side panel button can each be switched off, and the toolbar menu can open on Lists instead of Today.
- **Shortcuts**: Hold Alt+Shift and press O to open PowerTasks, L to toggle colours, H to show or hide hidden items, or M to move unfinished tasks to today immediately. Browsers can keep existing shortcuts or leave a conflicting key unassigned. Check **Settings > More > Keyboard shortcuts** for your actual keys.
- **Languages**: English, German, French, Spanish, Portuguese (Brazil), Japanese, Russian, Polish, Italian, Simplified and Traditional Chinese, Dutch, Turkish, Indonesian, Korean and Croatian. PowerTasks follows your browser's language, or the one you pick under **Settings > More**.
- If switched on, a moved task's deadline shifts by the same days, and an event keeps its end when you change its start.

PowerTasks warns you when tasks stay without a colour, and "Disconnect" takes back its Google access and clears the local task copies. Your tasks stay in Google Tasks.

Under **More**, use **Help** to write a review in the store you installed PowerTasks from. The link appears for Chrome Web Store and Microsoft Edge Add-ons installs.

## Your own Google client (optional)

Most people can skip this. Your own Google Cloud client lets you sign in directly with Google without routing sign-in through the PowerTasks server. Your account and tasks stay the same.

To set it up: in Google Cloud, create a personal-mode "Web application" OAuth client with the redirect address shown in **Settings > More > Help > Advanced Google sign-in (optional)**, enable the Google Tasks API and the Google Tasks MCP API (and the Google Drive API for settings sync), enter the client ID and secret there, and press Save. Saving both fields empty goes back to one-click sign-in. After switching, reconnect Google Tasks under **Lists**.

A developer can instead run `python3 -I scripts/make-config.py <downloaded client file>`.

## Moving with the computer off (optional)

[apps-script](../apps-script/README.md) has a small script for your own Google account that moves unfinished tasks every night.
