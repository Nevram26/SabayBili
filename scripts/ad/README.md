# SabayBili ad

Builds `docs/assets/sabaybili-ad.mp4` (1920×1080, 30 fps) from sharp offline stills of the live site, animated in Remotion. All timing lives in `src/timeline.ts`; capture, video and sound all read it.

```
npm install
npm run capture   # Playwright -> public/shots/*.jpg + public/shots.json
npm run sound     # music + synthesised SFX on the timeline -> public/mix.wav (-16 LUFS)
npm run render    # -> out/sabaybili-ad.mp4
```

- **Capture records a real payment on the live demo.** Re-seed right after, from the repo root:
  `SEED_OWNER_ID=98aee156-d4b7-4c0f-8818-fefdd26f191a npm run db:seed`
- **Music is not committed** (Pixabay licence). Put “Background Music” by lnplusmusic at `public/music.mp3` before `npm run sound`.
- If the app's UI changes, check the selectors in `capture.mjs`; overlays follow the measured rects automatically.
- A native `<select>` popup never shows in screenshots, so `capture.mjs` draws the open "Paid via" list from the select's real options for that one still.
- `public/` and `out/` are generated and gitignored.
