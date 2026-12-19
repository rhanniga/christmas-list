# list.hannigan.sh 🎄

A Christmas list whose checkboxes sync live for everyone, using GitHub Pages and the Firebase Realtime Database (the free Spark plan is plenty).

## 1. Firebase (about 5 minutes)
1. Go to https://console.firebase.google.com and create a project (you can turn off Analytics).
2. Go to **Build → Realtime Database → Create database**. Pick a region and start in **locked mode**.
3. On the **Rules** tab, paste in `database.rules.json` and click Publish.
   Anyone can read the claimed flags. Writes are allowed only as `claimed/<id>: true` or deleting a key, so nobody can put anything else in your database.
4. Go to **Project settings → General → Your apps → Web (</>)** and register an app. Copy the config into `firebaseConfig` in `index.html`.
   Make sure `databaseURL` is included. If your region isn't us-central1, it looks like `https://<project>-default-rtdb.<region>.firebasedatabase.app`.
   The web config is meant to be public, so it's fine to commit.

## 2. GitHub Pages
Each Pages custom domain needs its own repo, so don't put this in the hannigan.sh repo.
1. Create a new repo, e.g. `christmas-list`, and push `index.html`, `list.css`, `rooftops.js`, the `fonts/` folder, `CNAME`, and this README.
2. Go to **Settings → Pages → Deploy from branch → main / (root)**.
3. The custom domain should fill in from `CNAME` as `list.hannigan.sh`.

## 3. DNS
At your DNS provider for hannigan.sh, add:

| Type  | Name   | Value                     |
|-------|--------|---------------------------|
| CNAME | `list` | `<your-github-username>.github.io` |

If you use Cloudflare, set it to **DNS only** (grey cloud) until GitHub has issued the certificate. Once the DNS check passes, tick **Enforce HTTPS** in Pages settings.

## Editing the list
Edit the `ITEMS` array at the top of the script in `index.html`. Each item has a `tier` (1–3 hearts) that decides which group it shows up in. Once people have started checking things off, keep each `id` the same, since it's the sync key.

## Tips
- Refresh or press the die to switch between the neighborhood, alpine village, pagoda village, city, and clockwork village. The last scene is remembered in the current tab to avoid immediate repeats.
- Press pause to freeze Santa and the snow. If your device requests reduced motion, the scene starts paused.
- Go to `list.hannigan.sh/#nopeek` to see the list without spoilers about what's been claimed.
- To reset after Christmas, delete the `claimed` node in the Firebase console.
- Until the Firebase config is filled in, the page runs in preview mode and saves checkmarks only in your own browser.
