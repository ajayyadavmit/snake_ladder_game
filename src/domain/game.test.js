import test from "node:test";
import assert from "node:assert/strict";
import { advanceTurn, boardCells, calculateScore, createGame, FINISH_TILE, getJumps } from "./game.js";

test("board contains all 100 squares in a continuous serpentine layout", () => {
  const cells = boardCells();
  assert.equal(cells.length, FINISH_TILE);
  assert.deepEqual(cells.map((cell) => cell.number), Array.from({ length: 100 }, (_, index) => index + 1));
  assert.equal(cells[0].row, 9);
  assert.equal(cells[9].row, 9);
  assert.equal(cells[10].row, 8);
  assert.equal(cells[10].column, 9);
});

test("difficulty levels define a valid assortment of snakes and ladders", () => {
  assert.ok(getJumps("easy").snakes.length < getJumps("challenge").snakes.length);
  assert.ok(getJumps("easy").ladders.length > getJumps("challenge").ladders.length);
  assert.throws(() => createGame("impossible"), /Unknown difficulty/);
  assert.throws(() => createGame("steady", { opponentMode: "online" }), /Unknown opponent mode/);
});

test("players alternate turns and climb a ladder", () => {
  let game = createGame("steady");
  game = advanceTurn(game, 2);
  assert.equal(game.players[0].position, 23);
  assert.equal(game.players[1].position, 0);
  assert.equal(game.activePlayer, 1);
  assert.equal(game.turns, 1);
  assert.equal(game.moveNumber, 2);
  assert.match(game.message, /Sunny's turn!/);
  assert.deepEqual(game.lastMove, {
    playerId: "you",
    from: 0,
    roll: 2,
    landingPosition: 2,
    position: 23,
    movedSquares: 2,
    overshot: false,
    jump: { type: "ladder", from: 2, to: 23 },
  });
  assert.match(game.message, /ladder/i);
  assert.match(advanceTurn(game, 1).message, /Your turn!/);
});

test("two human players take turns manually and either player can win", () => {
  const options = {
    opponentMode: "human",
    playerOneName: "Ari",
    opponentName: "Sam",
  };
  let game = advanceTurn(createGame("steady", options), 2);
  assert.equal(game.players[1].name, "Sam");
  assert.equal(game.activePlayer, 1);
  assert.equal(game.turns, 1);
  assert.equal(game.moveNumber, 2);
  assert.match(game.message, /Pass the device\. Sam's turn!/);

  game = advanceTurn(game, 1);
  assert.equal(game.activePlayer, 0);
  assert.equal(game.turns, 2);
  assert.equal(game.moveNumber, 3);
  assert.match(game.message, /Your turn!/);

  const samWins = advanceTurn({
    ...createGame("steady", options),
    activePlayer: 1,
    players: [
      { id: "you", name: "Ari", position: 0 },
      { id: "player2", name: "Sam", position: 99 },
    ],
  }, 1);
  assert.equal(samWins.status, "won");
  assert.match(samWins.message, /Sam reached 100/);
});

test("landing on a snake moves the player down", () => {
  const game = {
    ...createGame("steady"),
    players: [{ id: "you", name: "You", position: 26 }, { id: "computer", name: "Sunny", position: 0 }],
  };
  const next = advanceTurn(game, 1);
  assert.equal(next.players[0].position, 5);
  assert.deepEqual(next.lastMove.jump, { type: "snake", from: 27, to: 5 });
  assert.match(next.message, /snake/i);
});

test("overshooting the finish leaves the player in place", () => {
  const game = {
    ...createGame("steady"),
    players: [{ id: "you", name: "You", position: 98 }, { id: "computer", name: "Sunny", position: 0 }],
  };
  const next = advanceTurn(game, 3);
  assert.equal(next.players[0].position, 98);
  assert.equal(next.status, "playing");
  assert.equal(next.lastMove.movedSquares, 0);
  assert.equal(next.lastMove.overshot, true);
});

test("exact roll wins and score stays within its minimum", () => {
  const game = {
    ...createGame("steady"),
    players: [{ id: "you", name: "You", position: 99 }, { id: "computer", name: "Sunny", position: 0 }],
    turns: 9,
  };
  const won = advanceTurn(game, 1);
  assert.equal(won.status, "won");
  assert.equal(won.players[0].position, FINISH_TILE);
  assert.equal(won.turns, 10);
  assert.equal(calculateScore(won.turns), 900);
  assert.equal(calculateScore(200), 100);
});

test("invalid dice values and moves after game over are rejected", () => {
  assert.throws(() => advanceTurn(createGame(), 0), /whole number/);
  const won = {
    ...createGame(),
    status: "won",
  };
  assert.throws(() => advanceTurn(won, 4), /game has ended/);
});
