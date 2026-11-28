# Sunny Steps — Snake & Ladders

A simple, classroom-friendly Snake and Ladders game. Play against Sunny, the computer player, or choose two-player mode and take turns with another person on the same device. The game is plain HTML, CSS, and JavaScript: no Firebase, database, npm packages, or build step is needed.

## Play

Open the published GitHub Pages link in a browser. In **Make it yours**, choose whether to play against Sunny or another human. In two-player mode, enter Player 2's nickname and pass the same device after each turn. Both players press the dice button to roll when it is their turn.

Before you play, the board itself draws a ladder or snake path between each special square and its destination. Arrows show the direction; `+` means squares gained and `−` means squares dropped. For example, on Steady, landing on square 2 follows the upward ladder to square 23, while landing on square 27 follows a snake down to square 5. The path lights up when a player lands on it. The move-by-move panel also explains each roll and jump.

Use **A−** and **A+** at the top to change text size. Your text size, nickname, colors, selected level, and five most recent wins are saved in this browser only. They are not sent to a server and do not sync between devices. Clearing this browser's site data will erase them.

## Publish on GitHub Pages

1. Install **GitHub Desktop** and sign in to your GitHub account.
2. In GitHub Desktop, choose **File → Add Local Repository** and select this project folder. If asked, choose the option to create a repository in this folder.
3. Enter a summary such as `Add Snake and Ladders game`, click **Commit to main**, then click **Publish repository**. You can make it public. Ensure `.github/workflows/deploy.yml`, `index.html`, and the `src` folder are included.
4. On GitHub, open your new repository and choose **Settings → Pages**.
5. Under **Build and deployment**, set **Source** to **GitHub Actions**.
6. Open **Actions**, select **Deploy to GitHub Pages**, and wait for the deployment to finish successfully.
7. Open **Settings → Pages** to get the game link. It looks like `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

The workflow publishes the static website directly; there is no npm install, Node setup, Firebase configuration, or database setup. New pushes to `main` publish automatically.

## Move rules

- Both players start before square 1. Your dice roll moves you that many squares.
- If you land exactly on a ladder or snake start, follow that jump once. The map under the board shows every start, destination, and distance moved.
- Reach square 100 with an exact roll to win. A roll that would pass 100 leaves you where you are.
- Scores use `max(100, 1000 - 10 × turns)`. In computer mode, only your turns count; in two-player mode, turns from both players count.

## Project files

- `index.html` — page entry point.
- `src/main.js` — browser interface, animation, local saving, and move explanations.
- `src/style.css` — layout, colors, responsive design, animation, and adjustable text sizes.
- `src/domain/game.js` — board, difficulty layouts, and game rules.
- `.github/workflows/deploy.yml` — publishes the static website to GitHub Pages.
