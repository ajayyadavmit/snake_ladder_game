# Game — Snake & Ladders

A simple, classroom-friendly Snake and Ladders game. Play against Sunny (the computer player), or choose two-player mode and take turns with another person on the same device.

The game uses plain HTML, CSS, and JavaScript. 

## Table of contents

- [Play](#play)
- [Publish on GitHub Pages](#publish-on-github-pages)
  - [Which deployment method should I use?](#which-deployment-method-should-i-use)
  - [Automatic deployment from `main` / `/(root)`](#automatic-deployment-from-main--root)
  - [Automatic deployment with GitHub Actions](#automatic-deployment-with-github-actions)
  - [Frequently asked deployment questions](#frequently-asked-deployment-questions)
- [Install from GitHub Packages](#install-from-github-packages)
- [Move rules](#move-rules)
- [Project files](#project-files)

## Play

Open the published GitHub Pages link in a browser. In **Make it yours**, choose whether to play against Sunny or another human. In two-player mode, enter Player 2's nickname and pass the same device after each turn. Both players press the dice button to roll when it is their turn.

Before you play, the board draws a ladder or snake path between each special square and its destination. Arrows show the direction; `+` means squares gained and `−` means squares dropped. For example, on Steady, landing on square 2 follows the upward ladder to square 23, while landing on square 27 follows a snake down to square 5. The path lights up when a player lands on it, and the move-by-move panel explains each roll and jump.

Use **A−** and **A+** at the top to change text size. Your text size, nickname, colors, selected level, and five most recent wins are saved in this browser only. They are not sent to a server and do not sync between devices. Clearing this browser's site data will erase them.

## Game: Move rules

- Both players start before square 1. Your dice roll moves you that many squares.
- If you land exactly on a ladder or snake start, follow that jump once. The map under the board shows every start, destination, and distance moved.
- Reach square 100 with an exact roll to win. A roll that would pass 100 leaves you where you are.
- Scores use `max(100, 1000 - 10 × turns)`. In computer mode, only your turns count; in two-player mode, turns from both players count.

## Publish on GitHub Pages

> [!IMPORTANT]
> Choose **one** Pages deployment source. Selecting **Deploy from a branch → `main` → `/(root)`** already enables automatic deployment; you do not need a workflow for that. The included `deploy.yml` is an alternative that requires **GitHub Actions** as the Pages source.

### Which deployment method should I use?

| Pages source in Settings → Pages | What happens when you push to `main`? | Is `deploy.yml` needed? |
| --- | --- | --- |
| **Deploy from a branch** → `main` → `/(root)` | GitHub Pages publishes the files in the repository root automatically. | No |
| **GitHub Actions** | The workflow prepares and publishes the website automatically. | Yes |

### Automatic deployment from `main` / `/(root)`

If you have already selected **Deploy from a branch**, **`main`**, and **`/(root)`** in **Settings → Pages**, GitHub Pages publishes the root of `main` whenever you push a change. For this static website, that is a complete deployment setup; the workflow is optional.

To use this method:

1. Make sure `index.html` is in the repository root.
2. In your repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose branch **`main`** and folder **`/(root)`**, then save.
5. Push your changes to `main`. Find the published site link in **Settings → Pages**.

> [!NOTE]
> A push to `main` can trigger the branch deployment without a `.yml` file. The `.yml` file is only needed when the Pages source is **GitHub Actions**.

### Automatic deployment with GitHub Actions

Use this method if you want the workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) to prepare and publish the site.

1. Publish the repository with `index.html`, the `src` folder, and `.github/workflows/deploy.yml`.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, select **Deploy to GitHub Pages**, and wait for the workflow to finish successfully.
4. Open **Settings → Pages** to get the game link. It looks like `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

The workflow runs on pushes to `main` and can also be started manually from the **Actions** tab. It copies the website files into `_site`, uploads that folder as a Pages artifact, and deploys it. There is no npm install, Node setup, Firebase configuration, or database setup.

> [!WARNING]
> If Pages is set to **Deploy from a branch**, this Actions workflow is not the selected publishing method. To deploy through the workflow, change the Pages source to **GitHub Actions**. If you prefer `main` / `/(root)`, you can leave the workflow unused or remove it.

### Frequently asked deployment questions

<details>
<summary><strong>I selected branch <code>main</code> and folder <code>/(root)</code>. Is deployment automatic?</strong></summary>

Yes. GitHub Pages publishes the root of `main` when you push changes. You do not need a YAML workflow for branch-based deployment.

</details>

<details>
<summary><strong>Why does this repository have <code>deploy.yml</code>?</strong></summary>

It is a second way to deploy. It prepares the static files as a Pages artifact and asks GitHub Actions to publish them. It is used when **Settings → Pages → Source** is set to **GitHub Actions**.

</details>

<details>
<summary><strong>Do I need both deployment methods?</strong></summary>

No. Use branch publishing (`main` / `/(root)`) for the simplest setup, or use the Actions workflow by selecting **GitHub Actions** as the Pages source. Pick the method that matches your Pages setting.

</details>

<details>
<summary><strong>Where can I find the website link or diagnose a failed deployment?</strong></summary>

Find the site URL in **Settings → Pages**. For the Actions method, open **Actions → Deploy to GitHub Pages** and inspect the latest run for errors. For branch publishing, verify that `index.html` is at the repository root and that Pages is set to `main` and `/(root)`.

</details>

## Install from GitHub Packages

> [!NOTE]
> This npm package distributes the game's static website files. It is not a JavaScript library to import into another program. No npm dependencies or build step are needed to play the game.

The package is published to GitHub Packages as [`@ajayyadavmit/sunny-steps-snake-ladders`](https://github.com/ajayyadavmit/snake_ladder_game/pkgs/npm/sunny-steps-snake-ladders). To install it, configure npm to use GitHub's registry for this scope and authenticate with a GitHub personal access token (classic) that has `read:packages` permission:

```sh
npm config set @ajayyadavmit:registry https://npm.pkg.github.com
npm login --scope=@ajayyadavmit --auth-type=legacy --registry=https://npm.pkg.github.com
npm install @ajayyadavmit/sunny-steps-snake-ladders
```

When prompted, use your GitHub username and the token as the password. Keep the token private; do not commit it to the repository.

The installed package contains `index.html` and the `src` assets. Copy those files into the public root of a static web server to host the game. For example:

```sh
cp -R node_modules/@ajayyadavmit/sunny-steps-snake-ladders/index.html \
  node_modules/@ajayyadavmit/sunny-steps-snake-ladders/src ./public/
```

### Publishing a new package version

The [package publishing workflow](.github/workflows/publish-package.yml) runs tests and publishes to GitHub Packages when a version tag is pushed. Update the version in `package.json`, create a matching tag, and push it:

```sh
git tag v1.0.0
git push origin v1.0.0
```

The tag must match the package version (for example, version `1.0.0` uses tag `v1.0.0`). GitHub Actions uses its repository-provided `GITHUB_TOKEN`; no personal token needs to be added as a secret for publishing.

> [!IMPORTANT]
> The first published package may be private by default. To allow others to install it, open the package's **Package settings** on GitHub and change its visibility to **Public**. Consumers still need to authenticate to GitHub Packages to install it.

# Git Tag v/s Git Release 
- A Git tag points to a specific commit. Pushing a tag is what triggers this project’s package-publishing workflow.
- A GitHub Release is an optional page on GitHub associated with a tag; creating one is not required by the workflow.
- The package version is in package.json. Here, the workflow requires it to match the tag: version 1.0.0 → tag v1.0.0.


## Project files

- `index.html` — page entry point.
- `src/main.js` — browser interface, animation, local saving, and move explanations.
- `src/style.css` — layout, colors, responsive design, animation, and adjustable text sizes.
- `src/domain/game.js` — board, difficulty layouts, and game rules.
- `.github/workflows/deploy.yml` — optional GitHub Actions deployment workflow.
- `.github/workflows/publish-package.yml` — publishes tagged versions to GitHub Packages.
- `package.json` — npm package metadata and test command.
