# 🎮 MastiGamePlay

A free, static HTML5 gaming website (HTML + CSS + vanilla JavaScript + JSON). No backend, no Node.js, no database – it runs on **GitHub Pages free hosting**.

## Folder structure

```
MastiGamePlay/
├── index.html      Home page
├── game.html       Game player page (one page for every game: game.html?id=snake)
├── 404.html        Custom "not found" page
├── style.css
├── script.js
├── games.json      <-- list of all games (edit this to add games)
├── .nojekyll
├── images/         snake.jpg, puzzle.jpg, racing.jpg
├── games/
│   ├── snake/index.html
│   ├── puzzle/index.html
│   └── racing/index.html
└── README.md
```

## Publish on GitHub Pages (works from an Android phone)

1. Create a free account at github.com and sign in (Chrome on Android is fine; for the website, open the browser menu and tick **Desktop site** if buttons look cramped).
2. Tap **+ → New repository**. Name it e.g. `MastiGamePlay`, set it to **Public**, tap **Create repository**.
3. Upload the files:
   - On your phone, unzip `MastiGamePlay.zip` with the Files app first.
   - In the repository tap **Add file → Upload files** and choose the files in the top folder (`index.html`, `game.html`, `404.html`, `style.css`, `script.js`, `games.json`, `README.md`, `.nojekyll`). Tap **Commit changes**.
   - GitHub's upload cannot always take folders from Android. Instead, use **Add file → Create new file**, type the full path in the name box (typing `/` makes a folder), e.g. `games/snake/index.html`, paste the contents, and commit. Repeat for `games/puzzle/index.html` and `games/racing/index.html`. Use **Upload files** inside the `images` folder (create it by uploading to a path like `images/…` from the desktop view) or upload the three JPG files after creating the folder with a placeholder file such as `images/readme.txt`.
   - On a computer you can simply drag the whole folder contents into the Upload page.
4. Go to **Settings → Pages**.
5. Under **Build and deployment → Source** choose **Deploy from a branch**. Select branch **main** and folder **/ (root)**, then tap **Save**.
6. Wait 1–3 minutes. Your site will be at `https://YOUR-USERNAME.github.io/MastiGamePlay/`. (The Pages settings screen shows the exact link.)

All paths in the project are relative, so it works under a repository URL like `/MastiGamePlay/` as well as on a custom domain.

## Add a new game (no code changes)

1. Create a folder `games/my-game/` with an `index.html` (the game must be self-contained or use relative paths).
2. Add a thumbnail, ideally 640×480 JPG, to `images/my-game.jpg`.
3. Add an entry to `games.json` (don't forget the comma between entries):

```json
{
  "id": "my-game",
  "title": "My Game",
  "category": "Action",
  "thumbnail": "images/my-game.jpg",
  "gameUrl": "games/my-game/index.html",
  "description": "Short description.",
  "instructions": "How to play (optional).",
  "keywords": ["fun", "fast"],
  "popular": true,
  "featured": false,
  "new": true
}
```

4. Commit. After GitHub Pages redeploys (about a minute) the game appears everywhere: sections, categories, search, related games.

Fields `instructions`, `keywords`, `new` are optional. Allowed categories: Action, Adventure, Racing, Puzzle, Arcade, Sports, Strategy, Multiplayer, Casual (any new category name you use also gets its own button automatically).

## Testing locally

Opening `index.html` by double-click will not load `games.json` (browsers block that). Run a tiny server instead, e.g. `python3 -m http.server` in the folder and open `http://localhost:8000`.

## Notes

- If a page looks outdated after an update, hard-refresh (the browser or GitHub Pages cache can lag a minute or two).
- Only add games you made or have permission to use.
- The 404 page works on both `user.github.io/repo/` and custom domains.
