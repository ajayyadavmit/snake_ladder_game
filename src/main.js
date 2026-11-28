import { advanceTurn, boardCells, calculateScore, createGame, getJumps, LEVELS } from "./domain/game.js";

const app = document.querySelector("#app");
const STORAGE_KEY = "sunny-steps-data";
const defaultSettings = {
  nickname: "Player",
  opponentMode: "computer",
  opponentName: "Player 2",
  snakeColor: "#e86652",
  diceColor: "#ffffff",
  level: "steady",
};

function readLocalData() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    const storedSettings = stored.settings && typeof stored.settings === "object"
      ? stored.settings
      : {};
    const savedScores = Array.isArray(stored.scores)
      ? stored.scores.filter((entry) => (
        entry
        && typeof entry === "object"
        && Number.isInteger(entry.score)
        && Number.isInteger(entry.turns)
        && Object.hasOwn(LEVELS, entry.level)
        && typeof entry.date === "string"
      )).slice(0, 5)
      : [];
    return {
      settings: {
        nickname: typeof storedSettings.nickname === "string"
          ? storedSettings.nickname.slice(0, 16)
          : defaultSettings.nickname,
        opponentMode: ["computer", "human"].includes(storedSettings.opponentMode)
          ? storedSettings.opponentMode
          : defaultSettings.opponentMode,
        opponentName: typeof storedSettings.opponentName === "string"
          ? storedSettings.opponentName.slice(0, 16)
          : defaultSettings.opponentName,
        snakeColor: /^#[0-9a-f]{6}$/i.test(storedSettings.snakeColor)
          ? storedSettings.snakeColor
          : defaultSettings.snakeColor,
        diceColor: /^#[0-9a-f]{6}$/i.test(storedSettings.diceColor)
          ? storedSettings.diceColor
          : defaultSettings.diceColor,
        level: Object.hasOwn(LEVELS, storedSettings.level)
          ? storedSettings.level
          : defaultSettings.level,
      },
      scores: savedScores,
      fontScale: Number.isInteger(stored.fontScale)
        ? Math.max(100, Math.min(150, stored.fontScale))
        : 120,
      error: null,
    };
  } catch (error) {
    return {
      settings: { ...defaultSettings },
      scores: [],
      fontScale: 120,
      error,
    };
  }
}

const localData = readLocalData();
const settings = {
  ...localData.settings,
};

function createConfiguredGame() {
  return createGame(settings.level, {
    opponentMode: settings.opponentMode,
    playerOneName: settings.nickname,
    opponentName: settings.opponentName,
  });
}

function isUnstartedGame() {
  return game.moveNumber === 1 && game.players.every((player) => player.position === 0);
}

let savedScores = localData.scores;
let fontScale = localData.fontScale;
let game = createConfiguredGame();
let busy = false;
let savedGame = false;
let visualPositions = null;
let highlightedJump = null;

app.innerHTML = `
  <main class="page-shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="Sunny Steps home">
        <span class="brand-mark" aria-hidden="true">☀</span>
        <span>sunny<span class="brand-light">steps</span></span>
      </a>
      <div class="topbar-actions">
        <div class="text-size-control" role="group" aria-label="Text size controls">
          <span>Text size</span>
          <button id="font-decrease" class="font-button" type="button" aria-label="Decrease text size">A−</button>
          <span id="font-size-value" class="font-size-value" aria-live="polite">100%</span>
          <button id="font-increase" class="font-button" type="button" aria-label="Increase text size">A+</button>
        </div>
        <span class="classroom-tag"><span aria-hidden="true">✦</span> PLAY &amp; LEARN</span>
      </div>
    </header>

    <section class="intro">
      <div class="intro-copy">
        <p class="eyebrow">A LITTLE LUCK, A LOT OF FUN</p>
        <h1>Snake <span>&amp;</span> Ladders</h1>
        <p class="subtitle">Climb high, watch out below, and make it all the way to 100!</p>
      </div>
      <div class="sun-doodle" aria-hidden="true"><span>✦</span><span>☀</span><span>✦</span></div>
    </section>

    <section class="game-layout" aria-label="Snake and Ladders game">
      <div class="board-card">
        <div class="board-heading">
          <div>
            <p class="section-kicker">THE PLAYING BOARD</p>
            <h2>Race to the top!</h2>
          </div>
          <div class="level-pill"><span class="level-dot"></span><span id="board-level">Steady</span></div>
        </div>
        <div class="board-frame">
          <div id="board" class="board" role="grid" aria-label="Game board with 100 squares"></div>
          <svg id="jump-paths" class="jump-paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
          <div class="board-start" aria-hidden="true">START</div>
        </div>
        <div class="board-legend">
          <span><i class="legend-marker ladder-marker">L</i> Ladder path: ↑ up (+ squares)</span>
          <span><i id="snake-legend" class="legend-marker snake-marker">S</i> Snake path: ↓ down (− squares)</span>
          <span><i class="legend-player you-marker">●</i> You</span>
          <span><i class="legend-player sunny-marker">●</i> <span id="opponent-legend">Sunny (computer)</span></span>
        </div>
        <section class="jump-guide" aria-labelledby="jump-guide-heading">
          <div class="jump-guide-heading">
            <div>
              <p class="section-kicker">KNOW BEFORE YOU ROLL</p>
              <h3 id="jump-guide-heading">Snake &amp; ladder map</h3>
            </div>
            <span id="jump-guide-level" class="jump-guide-level"></span>
          </div>
          <p id="jump-guide-intro" class="jump-guide-intro"></p>
          <div class="jump-guide-columns">
            <div class="jump-guide-group ladder-guide">
              <h4>🪜 Ladders — move up</h4>
              <ul id="ladder-guide-list"></ul>
            </div>
            <div class="jump-guide-group snake-guide">
              <h4>🐍 Snakes — slide down</h4>
              <ul id="snake-guide-list"></ul>
            </div>
          </div>
          <p class="jump-guide-rule">Roll the dice and move that many squares first. If you land exactly on a listed square, follow its arrow once. For example, on Steady, landing on 2 takes you up to 23; landing on 27 slides you down to 5.</p>
        </section>
      </div>

      <aside class="play-panel">
        <section class="turn-card" aria-live="polite">
          <div class="turn-topline">
            <span class="turn-badge"><span aria-hidden="true">✦</span> YOUR TURN</span>
            <span id="turn-counter" class="turn-count">Turn 1</span>
          </div>
          <div class="dice-area">
            <div id="dice" class="dice" aria-label="Dice not rolled yet"><span>?</span></div>
            <div class="dice-caption"><span class="dice-sparkle">✦</span> Roll to move <span class="dice-sparkle">✦</span></div>
          </div>
          <p id="game-message" class="game-message" aria-live="polite">Your turn! Roll the dice to begin.</p>
          <button id="roll-button" class="primary-button" type="button">
            <span aria-hidden="true">🎲</span> Roll the dice
          </button>
          <button id="new-game" class="text-button" type="button">Start a new game</button>
        </section>

        <section class="players-card">
          <div class="panel-heading"><h2>Players</h2><span class="tiny-sparkle">✦</span></div>
          <div id="you-player" class="player-row active-player">
            <span class="player-token you-token">●</span>
            <span class="player-name" id="you-name">Player</span>
            <span class="player-position" id="you-position">Start</span>
          </div>
          <div id="sunny-player" class="player-row">
            <span class="player-token sunny-token">●</span>
            <span class="player-name" id="opponent-name">Sunny <span class="computer-label">COMPUTER</span></span>
            <span class="player-position" id="sunny-position">Start</span>
          </div>
        </section>

        <section class="move-history-card" aria-labelledby="move-history-heading">
          <div class="panel-heading">
            <h2 id="move-history-heading">Move-by-move</h2>
            <span class="history-caption">LATEST MOVES</span>
          </div>
          <ol id="move-history" class="move-history" aria-live="polite">
            <li class="history-empty">Your first roll will appear here.</li>
          </ol>
        </section>

        <section class="local-scores-card" aria-labelledby="local-scores-heading">
          <div class="panel-heading">
            <h2 id="local-scores-heading">Your saved wins</h2>
            <span class="history-caption">THIS BROWSER ONLY</span>
          </div>
          <ol id="local-scores-list" class="local-scores-list">
            <li class="history-empty">Win a game and your score will be saved here.</li>
          </ol>
          <button id="clear-scores" class="text-button clear-scores-button" type="button" hidden>Clear saved wins</button>
        </section>

        <details class="settings-card" open>
          <summary><span>Make it yours</span><span class="settings-icon">⚙</span></summary>
          <div class="settings-content">
            <label class="field-label" for="nickname">Your nickname</label>
            <input id="nickname" class="nickname-input" type="text" maxlength="16" autocomplete="off" aria-describedby="nickname-note" />
            <small id="nickname-note" class="field-note">Choose a nickname. It stays in this browser.</small>

            <label class="field-label" for="opponent-mode">Who would you like to play?</label>
            <select id="opponent-mode" class="level-select">
              <option value="computer">Play against Sunny (computer)</option>
              <option value="human">Two human players (share this device)</option>
            </select>
            <div id="opponent-name-field" hidden>
              <label class="field-label" for="opponent-name-input">Player 2's nickname</label>
              <input id="opponent-name-input" class="nickname-input" type="text" maxlength="16" autocomplete="off" aria-describedby="opponent-note" />
              <small id="opponent-note" class="field-note">Take turns rolling on the same device.</small>
            </div>

            <label class="field-label" for="level-select">Game level</label>
            <select id="level-select" class="level-select">
              <option value="easy">Easy — fewer snakes</option>
              <option value="steady">Steady — classic fun</option>
              <option value="challenge">Challenge — extra snakes</option>
            </select>
            <small id="level-hint" class="field-note">${LEVELS[settings.level].hint}</small>

            <div class="color-settings">
              <label class="color-choice" for="snake-color">
                <span>Snake color</span><input id="snake-color" type="color" aria-label="Choose snake color" />
              </label>
              <label class="color-choice" for="dice-color">
                <span>Dice color</span><input id="dice-color" type="color" aria-label="Choose dice color" />
              </label>
            </div>
            <p class="settings-note">After the first move, level and opponent changes apply to your next game.</p>
          </div>
        </details>

        <section class="how-card">
          <span class="how-icon" aria-hidden="true">💡</span>
          <div><h2>How to play</h2><p id="how-to-play">Take turns with Sunny, the computer player. Land on a ladder to climb, or a snake to slide. Reach 100 with an exact roll to win!</p></div>
        </section>
        <p id="save-status" class="save-status" role="status"></p>
      </aside>
    </section>

    <footer class="footer"><span>Made for curious minds <span aria-hidden="true">✦</span></span><span>Take turns, cheer each other on, and have fun!</span></footer>
  </main>
`;

const board = document.querySelector("#board");
const rollButton = document.querySelector("#roll-button");
const message = document.querySelector("#game-message");
const dice = document.querySelector("#dice");
const saveStatus = document.querySelector("#save-status");
const newGameButton = document.querySelector("#new-game");

function persistLocalData() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      settings,
      scores: savedScores,
      fontScale,
    }));
    return true;
  } catch (error) {
    saveStatus.textContent = `This browser could not save your data: ${error.message}`;
    saveStatus.className = "save-status save-error";
    return false;
  }
}

function renderSavedScores() {
  const scoreList = document.querySelector("#local-scores-list");
  scoreList.replaceChildren();
  if (savedScores.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "Win a game and your score will be saved here.";
    scoreList.append(empty);
  } else {
    for (const entry of savedScores) {
      const item = document.createElement("li");
      item.className = "local-score-entry";
      const date = new Date(entry.date).toLocaleDateString();
      item.textContent = `${LEVELS[entry.level].label} · ${entry.score} points · ${entry.turns} turns · ${date}`;
      scoreList.append(item);
    }
  }
  document.querySelector("#clear-scores").hidden = savedScores.length === 0;
}

function setFontScale(value) {
  fontScale = Math.max(100, Math.min(150, value));
  document.documentElement.style.setProperty("--font-scale", fontScale / 100);
  document.querySelector("#font-size-value").textContent = `${fontScale}%`;
  persistLocalData();
}

function renderBoard() {
  const cells = boardCells();
  const jumps = getJumps(game.level);
  const ladders = new Map(jumps.ladders);
  const snakes = new Map(jumps.snakes);
  board.innerHTML = cells.map(({ number, row, column }) => {
    const ladder = ladders.has(number);
    const snake = snakes.has(number);
    const occupants = game.players.filter((player, index) => (
      (visualPositions?.[index] ?? player.position) === number
    ));
    const marker = ladder
      ? `<span class="jump-marker ladder-marker" title="Ladder: climb to ${ladders.get(number)}">L</span>`
      : snake
        ? `<span class="jump-marker snake-marker" title="Snake: slide to ${snakes.get(number)}">S</span>`
        : "";
    const tokens = occupants.map((player) => {
      const tokenClass = player.id === "you" ? "you-token" : "sunny-token";
      const tokenLabel = player.id === "you" ? "Y" : player.id === "computer" ? "☀" : "2";
      const title = player.id === "you" ? "You are here" : "Opponent is here";
      return `<span class="board-token moving-token ${tokenClass}" title="${title}">${tokenLabel}</span>`;
    }).join("");
    const shade = ((Math.floor((number - 1) / 10) + Math.floor((number - 1) % 10)) % 2) === 0 ? "tile-warm" : "tile-cool";
    const activeJumpPoint = highlightedJump
      ? number === highlightedJump.from
        ? " jump-start-active"
        : number === highlightedJump.to
          ? " jump-destination-active"
          : ""
      : "";
    const finishLabel = number === 100
      ? '<span class="finish-tile-label" aria-hidden="true">FINISH ✨</span>'
      : "";
    return `<div class="tile ${shade}${number === 100 ? " finish-tile" : ""}${activeJumpPoint}" role="gridcell" aria-label="Square ${number}${number === 100 ? ", finish" : ""}${ladder ? ", ladder" : ""}${snake ? ", snake" : ""}" style="grid-row:${row + 1};grid-column:${column + 1}"><span class="tile-number">${number}</span>${marker}${finishLabel}<span class="tile-players">${tokens}</span></div>`;
  }).join("");
  renderJumpPaths(jumps);
  document.querySelector("#board-level").textContent = LEVELS[game.level].label;
  document.querySelector("#snake-legend").style.setProperty("--snake-color", settings.snakeColor);
  renderJumpGuide(jumps);
}

function renderJumpPaths(jumps) {
  const svg = document.querySelector("#jump-paths");
  const cells = new Map(boardCells().map((cell) => [cell.number, cell]));
  const center = (number) => {
    const cell = cells.get(number);
    return { x: cell.column * 10 + 5, y: cell.row * 10 + 5 };
  };
  const highlightedKey = highlightedJump
    ? `${highlightedJump.type}-${highlightedJump.from}-${highlightedJump.to}`
    : null;
  const paths = [];

  for (const [type, jumpsForType] of [["ladder", jumps.ladders], ["snake", jumps.snakes]]) {
    for (const [from, to] of jumpsForType) {
      const start = center(from);
      const end = center(to);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy);
      const nx = -dy / length;
      const ny = dx / length;
      const key = `${type}-${from}-${to}`;
      const isHighlighted = key === highlightedKey;
      const visibility = highlightedKey
        ? isHighlighted ? " jump-route-current" : " jump-route-dimmed"
        : "";
      const classes = `jump-path jump-path-${type}${isHighlighted ? " jump-path-current" : ""}`;
      let shape = "";

      if (type === "ladder") {
        const railOffset = 0.85;
        const railA = `M ${start.x + nx * railOffset} ${start.y + ny * railOffset} L ${end.x + nx * railOffset} ${end.y + ny * railOffset}`;
        const railB = `M ${start.x - nx * railOffset} ${start.y - ny * railOffset} L ${end.x - nx * railOffset} ${end.y - ny * railOffset}`;
        const rungs = [];
        for (let distance = 0.16; distance < 0.9; distance += 0.16) {
          const x = start.x + dx * distance;
          const y = start.y + dy * distance;
          rungs.push(`<path class="ladder-rung" d="M ${x + nx * railOffset} ${y + ny * railOffset} L ${x - nx * railOffset} ${y - ny * railOffset}"/>`);
        }
        shape = `<path class="${classes}" d="${railA}"/><path class="${classes}" d="${railB}"/>${rungs.join("")}`;
      } else {
        const points = [];
        const waves = Math.max(2, Math.round(length / 8));
        for (let step = 0; step <= waves * 8; step += 1) {
          const progress = step / (waves * 8);
          const sway = Math.sin(progress * waves * Math.PI * 2) * 1.35;
          points.push(`${(start.x + dx * progress + nx * sway).toFixed(2)},${(start.y + dy * progress + ny * sway).toFixed(2)}`);
        }
        shape = `<polyline class="snake-outline" points="${points.join(" ")}"/><polyline class="${classes} snake-body" points="${points.join(" ")}"/><circle class="snake-head" cx="${start.x}" cy="${start.y}" r="1.7"/><circle class="snake-eye" cx="${start.x - nx * 0.55 - dx / length * 0.45}" cy="${start.y - ny * 0.55 - dy / length * 0.45}" r="0.28"/><circle class="snake-eye" cx="${start.x + nx * 0.55 - dx / length * 0.45}" cy="${start.y + ny * 0.55 - dy / length * 0.45}" r="0.28"/>`;
      }

      const middleX = (start.x + end.x) / 2 + nx * 2.4;
      const middleY = (start.y + end.y) / 2 + ny * 2.4;
      const distance = Math.abs(to - from);
      const label = type === "ladder" ? `+${distance}` : `−${distance}`;
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;
      const arrowClass = type === "ladder" ? "ladder-arrowhead" : "snake-arrowhead";
      const arrow = `<path class="jump-direction-arrow ${arrowClass}" d="M -1.6 -1.35 L 1.7 0 L -1.6 1.35 Z" transform="translate(${end.x} ${end.y}) rotate(${angle})"/>`;
      paths.push(`<g class="jump-route${visibility}" data-jump="${key}" aria-label="${type === "ladder" ? "Ladder" : "Snake"} from square ${from} to square ${to}, ${type === "ladder" ? "up" : "down"} ${distance}">${shape}${arrow}<text class="jump-distance jump-distance-${type}" x="${middleX.toFixed(2)}" y="${middleY.toFixed(2)}">${label}</text></g>`);
    }
  }

  svg.innerHTML = `
    ${paths.join("")}
  `;
}

function renderJumpGuide(jumps) {
  const guide = document.querySelector(".jump-guide");
  if (guide.dataset.level === game.level) return;
  guide.dataset.level = game.level;
  document.querySelector("#jump-guide-level").textContent = `${LEVELS[game.level].label} board`;
  document.querySelector("#jump-guide-intro").textContent =
    `These are all the special squares on this board. You only climb or slide if your move ends exactly on one of these numbers.`;

  const ladderList = document.querySelector("#ladder-guide-list");
  ladderList.replaceChildren();
  for (const [start, end] of jumps.ladders) {
    const item = document.createElement("li");
    item.textContent = `Square ${start} → ${end} (up ${end - start})`;
    ladderList.append(item);
  }

  const snakeList = document.querySelector("#snake-guide-list");
  snakeList.replaceChildren();
  for (const [start, end] of jumps.snakes) {
    const item = document.createElement("li");
    item.textContent = `Square ${start} → ${end} (down ${start - end})`;
    snakeList.append(item);
  }
}

function renderGame() {
  renderBoard();
  const you = game.players[0];
  const opponent = game.players[1];
  const isComputerOpponent = opponent.id === "computer";
  const turnBadge = document.querySelector(".turn-badge");
  document.querySelector("#you-name").textContent = settings.nickname;
  document.querySelector("#you-position").textContent = you.position ? `Square ${you.position}` : "Start";
  document.querySelector("#sunny-position").textContent = opponent.position ? `Square ${opponent.position}` : "Start";
  document.querySelector("#turn-counter").textContent = `Turn ${game.moveNumber}`;
  turnBadge.textContent = game.status !== "playing"
    ? "GAME OVER"
    : game.activePlayer === 0
      ? "YOUR TURN"
      : `${opponent.name.toUpperCase()}'S TURN`;
  document.querySelector("#you-player").classList.toggle("active-player", game.activePlayer === 0 && game.status === "playing");
  document.querySelector("#sunny-player").classList.toggle("active-player", game.activePlayer === 1 && game.status === "playing");
  const opponentName = document.querySelector("#opponent-name");
  opponentName.replaceChildren(document.createTextNode(opponent.name));
  if (isComputerOpponent) {
    const computerLabel = document.createElement("span");
    computerLabel.className = "computer-label";
    computerLabel.textContent = "COMPUTER";
    opponentName.append(computerLabel);
  }
  document.querySelector("#opponent-legend").textContent = isComputerOpponent
    ? "Sunny (computer)"
    : opponent.name;
  document.querySelector("#how-to-play").textContent = isComputerOpponent
    ? "Take turns with Sunny, the computer player. Land on a ladder to climb, or a snake to slide. Reach 100 with an exact roll to win!"
    : `Take turns with ${opponent.name} on this device. Pass the device after each roll. Land on a ladder to climb, or a snake to slide. Reach 100 with an exact roll to win!`;
  message.textContent = game.message;
  rollButton.disabled = busy || game.status !== "playing";
  const winner = game.players.find((player) => player.position === 100);
  const buttonIcon = document.createElement("span");
  buttonIcon.setAttribute("aria-hidden", "true");
  const buttonLabel = game.status === "won"
    ? `${winner.name} wins!`
    : game.status === "lost"
      ? "Play again"
      : busy
        ? isComputerOpponent && game.activePlayer === 1
        ? "Sunny is rolling..."
        : "Moving..."
        : game.activePlayer === 1 && !isComputerOpponent
        ? `${opponent.name}: roll the dice`
        : "Roll the dice";
  buttonIcon.textContent = game.status === "won"
    ? "🏆"
    : game.status === "lost"
      ? "✨"
      : "🎲";
  rollButton.replaceChildren(buttonIcon, document.createTextNode(` ${buttonLabel}`));
  dice.setAttribute("aria-label", game.lastRoll ? `Last dice roll: ${game.lastRoll}` : "Dice not rolled yet");
}

function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}

function addMoveHistory(move, playerName) {
  const history = document.querySelector("#move-history");
  history.querySelector(".history-empty")?.remove();

  const item = document.createElement("li");
  item.className = "history-entry";
  const heading = document.createElement("strong");
  heading.textContent = `${playerName} · rolled ${move.roll}`;
  item.append(heading);

  const details = document.createElement("ul");
  const start = move.from === 0 ? "Start (square 0)" : `Square ${move.from}`;
  const end = move.position === 0 ? "Start (square 0)" : `square ${move.position}`;
  const lines = [
    `Started at ${start}.`,
    `Dice showed ${move.roll}.`,
  ];

  if (move.overshot) {
    lines.push(`Needed an exact roll to reach 100; stayed at square ${move.from} (0 squares moved).`);
  } else {
    const route = Array.from(
      { length: move.movedSquares },
      (_, index) => move.from + index + 1,
    );
    const routeText = [move.from === 0 ? "Start" : String(move.from), ...route].join(" → ");
    lines.push(`Moved ${move.movedSquares} ${move.movedSquares === 1 ? "square" : "squares"}: ${routeText}.`);
    if (move.jump?.type === "ladder") {
      lines.push(`🪜 Ladder! Climbed from square ${move.jump.from} to square ${move.jump.to}.`);
    } else if (move.jump?.type === "snake") {
      lines.push(`🐍 Snake! Slid from square ${move.jump.from} back to square ${move.jump.to}.`);
    }
  }
  lines.push(`Now at ${end}.`);

  for (const line of lines) {
    const detail = document.createElement("li");
    detail.textContent = line;
    details.append(detail);
  }
  item.append(details);
  history.prepend(item);
  while (history.children.length > 6) history.lastElementChild.remove();
}

async function animatePlayerMove(playerIndex, move) {
  highlightedJump = null;
  visualPositions = game.players.map((player) => player.position);
  renderBoard();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stepDelay = reducedMotion ? 30 : 170;

  for (let square = move.from + 1; square <= move.landingPosition; square += 1) {
    visualPositions[playerIndex] = square;
    renderBoard();
    await new Promise((resolve) => window.setTimeout(resolve, stepDelay));
  }

  if (move.jump) {
    highlightedJump = move.jump;
    renderBoard();
    await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 30 : 350));
    visualPositions[playerIndex] = move.jump.to;
    renderBoard();
    await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 30 : 350));
  }

  visualPositions = null;
}

function animateDice(roll) {
  dice.classList.remove("rolling");
  void dice.offsetWidth;
  dice.classList.add("rolling");
  dice.innerHTML = `<span>${roll}</span>`;
}

function submitWinningScore() {
  if (savedGame) return;
  savedGame = true;
  const score = calculateScore(game.turns);
  const winner = game.players.find((player) => player.position === 100);
  savedScores.unshift({
    score,
    level: game.level,
    turns: game.turns,
    date: new Date().toISOString(),
  });
  savedScores = savedScores.slice(0, 5);
  renderSavedScores();
  const stored = persistLocalData();
  saveStatus.textContent = stored
    ? `${winner.name} earned ${score} points. The win is saved in this browser only.`
    : `${winner.name} earned ${score} points, but this browser could not save the win.`;
  saveStatus.className = "save-status";
  saveStatus.classList.add(stored ? "save-success" : "save-error");
}

async function takeTurn() {
  if (busy || game.status !== "playing") return;
  busy = true;
  renderGame();
  const roll = rollDice();
  animateDice(roll);
  const nextGame = advanceTurn(game, roll);
  addMoveHistory(nextGame.lastMove, game.players[game.activePlayer].name);
  await animatePlayerMove(game.activePlayer, nextGame.lastMove);
  game = nextGame;
  renderGame();
  if (game.status === "won") {
    busy = false;
    await submitWinningScore();
    return;
  }
  if (game.opponentMode === "computer" && game.players[game.activePlayer].id === "computer") {
    await new Promise((resolve) => window.setTimeout(resolve, 850));
    const sunnyRoll = rollDice();
    animateDice(sunnyRoll);
    const sunnyGame = advanceTurn(game, sunnyRoll);
    addMoveHistory(sunnyGame.lastMove, game.players[game.activePlayer].name);
    await animatePlayerMove(game.activePlayer, sunnyGame.lastMove);
    game = sunnyGame;
    renderGame();
    if (game.status === "lost") {
      saveStatus.textContent = "";
      saveStatus.className = "save-status";
    }
  }
  busy = false;
  renderGame();
}

rollButton.addEventListener("click", takeTurn);
newGameButton.addEventListener("click", () => {
  game = createConfiguredGame();
  busy = false;
  savedGame = false;
  visualPositions = null;
  highlightedJump = null;
  document.querySelector("#move-history").innerHTML = '<li class="history-empty">Your first roll will appear here.</li>';
  saveStatus.textContent = "";
  saveStatus.className = "save-status";
  dice.innerHTML = "<span>?</span>";
  renderGame();
});

document.querySelector("#nickname").addEventListener("input", (event) => {
  settings.nickname = event.target.value.trim().slice(0, 16) || "Player";
  game.players[0].name = settings.nickname;
  persistLocalData();
  renderGame();
});

const opponentModeSelect = document.querySelector("#opponent-mode");
const opponentNameField = document.querySelector("#opponent-name-field");
const opponentNameInput = document.querySelector("#opponent-name-input");
opponentModeSelect.addEventListener("change", (event) => {
  settings.opponentMode = event.target.value;
  opponentNameField.hidden = settings.opponentMode !== "human";
  persistLocalData();
  if (isUnstartedGame()) game = createConfiguredGame();
  renderGame();
});

opponentNameInput.addEventListener("input", (event) => {
  settings.opponentName = event.target.value.trim().slice(0, 16) || "Player 2";
  persistLocalData();
  if (isUnstartedGame()) game = createConfiguredGame();
  renderGame();
});

document.querySelector("#level-select").addEventListener("change", (event) => {
  settings.level = event.target.value;
  document.querySelector("#level-hint").textContent = LEVELS[settings.level].hint;
  persistLocalData();
  if (isUnstartedGame()) {
    game = createConfiguredGame();
    renderGame();
  } else {
    renderBoard();
  }
});
document.querySelector("#clear-scores").addEventListener("click", () => {
  savedScores = [];
  renderSavedScores();
  if (persistLocalData()) {
    saveStatus.textContent = "Saved wins were cleared from this browser.";
    saveStatus.className = "save-status";
  }
});

document.querySelector("#font-decrease").addEventListener("click", () => setFontScale(fontScale - 10));
document.querySelector("#font-increase").addEventListener("click", () => setFontScale(fontScale + 10));

document.querySelector("#snake-color").addEventListener("input", (event) => {
  settings.snakeColor = event.target.value;
  document.documentElement.style.setProperty("--snake-color", settings.snakeColor);
  persistLocalData();
  renderBoard();
});

document.querySelector("#dice-color").addEventListener("input", (event) => {
  settings.diceColor = event.target.value;
  document.documentElement.style.setProperty("--dice-color", settings.diceColor);
  persistLocalData();
});

document.querySelector("#nickname").value = settings.nickname;
opponentModeSelect.value = settings.opponentMode;
opponentNameField.hidden = settings.opponentMode !== "human";
opponentNameInput.value = settings.opponentName;
document.querySelector("#level-select").value = settings.level;
document.querySelector("#level-hint").textContent = LEVELS[settings.level].hint;
document.querySelector("#snake-color").value = settings.snakeColor;
document.querySelector("#dice-color").value = settings.diceColor;
document.documentElement.style.setProperty("--font-scale", fontScale / 100);
document.querySelector("#font-size-value").textContent = `${fontScale}%`;
document.documentElement.style.setProperty("--snake-color", settings.snakeColor);
document.documentElement.style.setProperty("--dice-color", settings.diceColor);
renderSavedScores();
if (localData.error) {
  saveStatus.textContent = `Saved settings could not be read: ${localData.error.message}`;
  saveStatus.className = "save-status save-error";
}
renderGame();
