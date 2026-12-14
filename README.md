# The Ascendant Age

A single-player, pausable strategy game for phones and desktop browsers. Found a civilization in Aevora, build automated production lines, define a faith or practice secular magic, organize armies, trade with foreign councils, and compete for six victories. A match lasts up to 120 simulation minutes. You can keep playing after the results.

## Play

The game starts in the valley of Aurelia. Use the lower-right **pause** button to give orders without advancing the clock. Tap the speed beside it to cycle through 1×, 2×, 4× and 0.5×. On desktop, the space bar pauses, arrow keys pan, +/− zoom and Escape steps back.

- Tap **Build**, choose a site and select a highlighted hex. Confirm your choice in the bottom bar. Select a finished site to upgrade or remove it.
- Tap the **crest** to see the ages. The top resource strip opens stock histories and production estimates. The **bell** shows expiring events and the activity log.
- Open **Research → Victory** to see the six goals and queue a discovery path. Commit from minute 90 and keep your project running for eight minutes. If nobody wins earlier, score decides at minute 120.
- **Industry** opens the 32×32 factory floor. A small timber line runs automatically in the default game. Try selecting its mill or placing a blueprint. Turn off the starter line in the new-world options for a blank floor.
- **Arcana** lets you found a religion, channel through a shrine, and develop a spell tradition. You can also study magic without adopting a religion.
- **Command** lets you recruit a company. Tap a destination on the map for movement orders or send a company from Seats.
- **Empire** opens city management, government, trade and culture. Open the upper-right **realm menu** for civilization design, great people, wonders, outposts, help and saved games.
- Survey an unoccupied hex, wait for the crew to return, then revisit that hex to commission an outpost. Each shipment needs a vehicle and fare. Tap Layers → Freight to see the network.
- On victory, resume time and enter **Research → Realms**. Gates, islands, colonies and long-term research are available in the same save.

### Saves and new games

Three local manual slots and three rotating autosaves use IndexedDB. Opening Save & load pauses play. Restored worlds begin paused. The game stops in the background. Export a JSON snapshot before clearing browser data or moving between devices or web addresses. Import saves you trust. Settings → Save & load also starts a new world with a seed, difficulty and starter-line option. The default difficulty is Standard.

### Running the project

Use Node.js 24 with npm. From the project folder run the following.

```sh
npm ci
npm run dev
```

For the offline-capable static web app run the following.

```sh
npm run build
npm run preview
```

Open http://localhost:3000 in a browser. The production build in `dist/` can be served from HTTPS or localhost. It caches its current scripts, fonts and paintings after the first successful visit. The preview server uses port 3000. Configure the intended host in vite.config.ts if you use a custom preview hostname. No database server, account, API key or game service is required.

To bundle scripts, fonts, worker and images in one HTML file, run `npm run standalone` after building. Web hosting is recommended for phones. Browser restrictions on local HTML files can interfere with workers and persistent storage.

### Verification and continuation

- `npm test` runs the simulation tests.
- `npm run verify` runs the tests and regenerates the versioned content manifest and JSON files in `design/data`.
- `npm run test:mobile` runs a Playwright touch walkthrough against the dev server. Set `URL=http://127.0.0.1:3000` to exercise the production server. The Chromium check uses /usr/bin/chromium. Set `WEBKIT=1` to use a local Playwright WebKit installation.
- `npm run test:offline` uses the production preview on port 3000 to exercise a cached reload and verify research survives.
- [Developer handoff](design/implementation.md) describes the implemented rules, assumptions, limitations and next work. [Content index](design/registry.md) lists the JSON registries and checks.

### Art and audio

The painted terrain, building sprites, age variants and icons were generated for this project. The map overlays and effects are rendered at runtime. Music and UI chimes are synthesized in the browser and default to off. Fonts ship locally with the app. Third-party software and font licenses are in the licenses folder.
