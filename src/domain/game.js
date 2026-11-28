export const FINISH_TILE = 100;

const JUMPS_BY_LEVEL = {
  easy: {
    ladders: [
      [3, 22], [8, 30], [13, 24], [20, 41], [28, 55],
      [36, 57], [51, 72], [71, 92],
    ],
    snakes: [
      [27, 5], [47, 25], [56, 38], [78, 59], [95, 75],
    ],
  },
  steady: {
    ladders: [
      [2, 23], [8, 34], [20, 41], [28, 55], [36, 57],
      [51, 72], [71, 92], [80, 99],
    ],
    snakes: [
      [27, 5], [40, 3], [43, 18], [54, 31],
      [66, 45], [76, 58], [89, 53], [99, 69],
    ],
  },
  challenge: {
    ladders: [
      [2, 23], [8, 34], [20, 41], [28, 55], [36, 57],
      [51, 72], [71, 92],
    ],
    snakes: [
      [17, 4], [27, 5], [40, 3], [43, 18], [54, 31],
      [62, 16], [66, 45], [76, 58], [89, 53], [99, 69],
    ],
  },
};

export const LEVELS = {
  easy: { label: "Easy", hint: "Fewer snakes and more helpful ladders." },
  steady: { label: "Steady", hint: "A classic mix of snakes and ladders." },
  challenge: { label: "Challenge", hint: "Extra snakes make every move count!" },
};

export function getJumps(level) {
  const jumps = JUMPS_BY_LEVEL[level];
  if (!jumps) throw new RangeError(`Unknown difficulty level: ${level}`);
  return jumps;
}

export function createGame(level = "steady", {
  opponentMode = "computer",
  playerOneName = "Player",
  opponentName = "Player 2",
} = {}) {
  getJumps(level);
  if (!["computer", "human"].includes(opponentMode)) {
    throw new RangeError(`Unknown opponent mode: ${opponentMode}`);
  }
  const secondPlayerName = opponentMode === "computer" ? "Sunny" : opponentName.trim() || "Player 2";
  return {
    level,
    opponentMode,
    players: [
      { id: "you", name: playerOneName.trim() || "Player", position: 0 },
      { id: opponentMode === "computer" ? "computer" : "player2", name: secondPlayerName, position: 0 },
    ],
    activePlayer: 0,
    turns: 0,
    moveNumber: 1,
    lastRoll: null,
    lastMove: null,
    status: "playing",
    message: "Your turn! Roll the dice to begin.",
  };
}

export function calculateScore(turns) {
  return Math.max(100, 1000 - turns * 10);
}

export function advanceTurn(game, roll) {
  if (game.status !== "playing") {
    throw new Error("This game has ended. Start a new game to play again.");
  }
  if (!Number.isInteger(roll) || roll < 1 || roll > 6) {
    throw new RangeError("A dice roll must be a whole number from 1 to 6.");
  }

  const player = game.players[game.activePlayer];
  const turns = game.turns + (player.id === "you" || game.opponentMode === "human" ? 1 : 0);
  const attemptedPosition = player.position + roll;
  const overshot = attemptedPosition > FINISH_TILE;
  const nextPosition = overshot
    ? player.position
    : attemptedPosition;
  const jumps = getJumps(game.level);
  const ladder = jumps.ladders.find(([start]) => start === nextPosition);
  const snake = jumps.snakes.find(([start]) => start === nextPosition);
  const jump = ladder ?? snake;
  const position = jump ? jump[1] : nextPosition;
  const lastMove = {
    playerId: player.id,
    from: player.position,
    roll,
    landingPosition: nextPosition,
    position,
    movedSquares: overshot ? 0 : roll,
    overshot,
    jump: jump
      ? {
          type: ladder ? "ladder" : "snake",
          from: nextPosition,
          to: position,
        }
      : null,
  };
  const players = game.players.map((entry, index) => (
    index === game.activePlayer ? { ...entry, position } : entry
  ));
  const landedOn = jump
    ? ladder
      ? `A ladder! You climbed to ${position}.`
      : `A snake! It slid you back to ${position}.`
    : attemptedPosition > FINISH_TILE
      ? `You need an exact roll to reach ${FINISH_TILE}.`
      : `${player.name} moved to square ${position}.`;

  if (position === FINISH_TILE) {
    const computerWon = player.id === "computer";
    return {
      ...game,
      players,
      turns,
      moveNumber: game.moveNumber + 1,
      lastRoll: roll,
      lastMove,
      status: computerWon ? "lost" : "won",
      message: computerWon
        ? "Sunny reached the finish first. Great game—try again!"
        : `${player.name} reached ${FINISH_TILE} in ${turns} turns. Amazing!`,
    };
  }

  const nextActivePlayer = (game.activePlayer + 1) % game.players.length;
  const nextPlayer = players[nextActivePlayer];
  const nextTurnMessage = nextPlayer.id === "you"
    ? "Your turn!"
    : nextPlayer.id === "computer"
      ? "Sunny's turn!"
      : `Pass the device. ${nextPlayer.name}'s turn!`;
  return {
    ...game,
    players,
    activePlayer: nextActivePlayer,
    turns,
    moveNumber: game.moveNumber + 1,
    lastRoll: roll,
    lastMove,
    message: `${landedOn} ${nextTurnMessage}`,
  };
}

export function boardCells() {
  return Array.from({ length: FINISH_TILE }, (_, index) => {
    const rowFromBottom = Math.floor(index / 10);
    const offset = index % 10;
    const column = rowFromBottom % 2 === 0 ? offset : 9 - offset;
    return {
      number: index + 1,
      row: 9 - rowFromBottom,
      column,
    };
  });
}
