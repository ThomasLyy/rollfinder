# Rollfinder — roadmap

What is left to do, most useful first. Done features are in the git history.

## Before sharing the app with anyone

- [ ] **Permission for the game data.** The APK bundles `data/generated/` (Foundry PF2e text and the French
      translations). Fine for your own phone. Before giving the APK to others or putting it on a store, get
      permission from the translation authors and check Paizo's Community Use Policy (credit line, no paywall).
- [ ] **Test on a real Android phone** (preview APK, see "Building the APK"). Only the web version has been
      tried by hand; the Android bundle compiles, but no screen has been opened on a device.
- [ ] **Hold the splash screen until the saved characters are loaded.** Today the default character shows for a
      moment, and a change made in that moment is lost when the saved roster arrives (`hooks/usePersistentState.ts`).

## Rules not handled yet

### Character building
- [ ] Deities: champion and cleric choices (sanctification, favored weapon, divine font).
- [ ] Choices that depend on an earlier choice: exemplar's extra ikons, kineticist's second element, and the like.
- [ ] Backgrounds that let you pick the skill feat (only fixed background feats are granted).
- [ ] Skills granted by class options (racket, muse…) are not listed in "Compétences formées" and can be
      picked again as free picks.
- [ ] Heritage vision changes (low-light vision → darkvision) are ignored.

### Combat and play
- [ ] Armor: Strength requirement, check penalty and speed penalty.
- [ ] Enfeebled should lower damage as well as Strength-based checks.
- [ ] Shield HP can show below 0 when its max HP is lowered after taking damage.
- [ ] HP can show below 0 when max HP drops (drained raised) after taking damage.

### Spells
- [ ] Slot tables for psychic, magus, summoner, animist and necromancer (set by hand today).
- [ ] Slot counts set by hand stay fixed after a level-up; a "back to the class table" reset.
- [ ] Spontaneous casters: repertoire vs signature spells; prepared casters: prepare per slot.
- [ ] Rituals (excluded from the import).

### Inventory
- [ ] Money, bulk and carried items.
- [ ] Runes (potency, striking, resilient) chosen from a list instead of typed bonuses.

## Code health (from the audit)

- [ ] `utils/build.ts` recomputes ability modifiers many times per sheet (`intIncreasedAt` for each level). About
      1–3 ms today; memoise only if it ever shows on a slow phone.
- [ ] NativeWind v5 (Tailwind v4, `react-native-css`) once it leaves release candidate; v4 is still the stable
      line. Then drop the `darkMode: "class"` workaround in `tailwind.config.js` if it is no longer needed.
- [ ] TypeScript: React Native 0.88 uses the strict TS API by default; it type-checks today, keep it that way.
- [ ] Main bundle is ~4 MB on web because classes carry option descriptions; move descriptions to a lazy file
      if the first load feels slow.

## Building the APK

The game data must exist locally first: `npm run import-data`.

```
npx eas-cli login                                  # once, your Expo account
npx eas-cli build -p android --profile preview     # APK, installable directly (link + QR code at the end)
npx eas-cli build -p android --profile production  # .aab for the Play Store
```

- `eas.json` has the two profiles; `.easignore` makes EAS upload `data/generated/` (gitignored, so EAS would
  otherwise skip it and the bundle would fail).
- EAS picks the Node version from the SDK; locally use Node 24 LTS.
- Bump `expo.android.versionCode` in `app.json` for each build you install over an older one.
- Package id: `com.thomaslyy.rollfinder` (cannot change once on the Play Store).
