# Modifier

A browser extension that cuts YouTube distractions and turns your daily limit into a streak game.

## Features

- **No Shorts:** any `youtube.com/shorts` link redirects to the YouTube homepage.
- **No homepage feed:** videos are replaced with your streak, rank and time spent today.
- **Search first:** the cursor goes straight to the search bar on the homepage.
- **Light and dark mode:** the homepage panel follows YouTube's theme.

## Installation

Works in Chrome, Edge, Brave and other Chromium browsers.

1. Put all the extension files in one folder.
2. Open `chrome://extensions` (or your browser's extensions page).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the folder.
5. Refresh any open YouTube tabs.

## How the streak works

- Pick a daily limit of 15, 30, 60 or 90 minutes. The default is 60.
- Each finished day under the limit adds one to your streak. Days without YouTube count too.
- Going over the limit resets the streak.
- On install day a new limit applies immediately. After that, it starts the next day.

| Streak (days) | Rank |
|---|---|
| 0 | Rookie |
| 3 | Bronze |
| 7 | Silver |
| 14 | Gold |
| 30 | Platinum |
| 60 | Diamond |
| 100 | Legend |

## How time is counted

Time counts while a YouTube tab is focused, or while a video is playing. Multiple tabs are not counted twice.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Extension settings and permissions |
| `rules.json` | Redirects direct Shorts links |
| `background.js` | Tracks time and streaks |
| `content.js` | Homepage panel, search focus and in-page Shorts blocking |
| `content.css` | Hides the feed and styles the panel |

## Permissions and privacy

- `storage`: saves your time, limit and streak in your browser.
- `declarativeNetRequestWithHostAccess` and access to `youtube.com`: redirect Shorts and change YouTube pages.

The extension sends no data to any server.

## Limitations

- Desktop `www.youtube.com` only for the homepage panel and search focus.
- Removing the extension erases your stats.
- A change to YouTube's page layout could break the panel or search focus.