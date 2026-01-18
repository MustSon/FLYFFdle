import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import monsters from "./monstersData.js";
import items from "./itemsData.js";

const app = express();
app.use(cors());

const imageMap: Record<string, string> = {};

app.get("/monster/:key", async (req, res) => {
  try {
    const realImage = imageMap[req.params.key];
    if (!realImage) return res.sendStatus(404);

    const url = `https://api.flyff.com/image/monster/${realImage}`;
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    res.set("Content-Type", "image/png");
    res.send(Buffer.from(buffer));
  } catch (err) {
    if (!res.headersSent) {
      res.sendStatus(500);
    }
  }
});

app.get("/item/:key", async (req, res) => {
  try {
    const realImage = imageMap[req.params.key];
    if (!realImage) return res.sendStatus(404);

    const url = `https://api.flyff.com/image/item/${realImage}`;
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    res.set("Content-Type", "image/png");
    res.send(Buffer.from(buffer));
  } catch (err) {
    if (!res.headersSent) {
      res.sendStatus(500);
    }
  }
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "*" },
});

export type Monster = {
  id: number;
  name: string;
  level: number;
  image: string;
  type: "monster";
};
export type Item = {
  id: number;
  name: string;
  level: number;
  image: string;
  type: "item";
};
type PlayCard = (Monster & { type: "monster" }) | (Item & { type: "item" });

type Player = {
  player_id: string;
  playerName: string;
  isPlaying: boolean;
  Points: number;
  correctGuess: boolean;
};

type Message = {
  playerID: string;
  playerName: string;
  text: string;
  time: number;
};

type Lobby = {
  host: string;
  gameStarted: boolean;
  currentRound: number;
  players: Record<string, Player>;
  currentCard: Monster | Item;
  remainingMonsters: Monster[];
  remainingItems: Item[];
  roundTimer: number;
  nextRoundTimer: number;
  messages: Message[];
  currenCardNameServer: string;
};

const lobbies: Record<string, Lobby> = {};
const roundIntervals: Record<string, NodeJS.Timeout> = {};
const lobbyIntervals: Record<string, NodeJS.Timeout> = {};
const ROUND_TIME_DURATION = 30;
const GAME_ROUNDS = 12;
const GLOBAL_REVEAL_TIMING = 2;

function setPlayer(playerID: string, playerName: string): Player {
  return {
    player_id: playerID,
    playerName,
    isPlaying: false,
    Points: 0,
    correctGuess: false,
  };
}
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("createLobby", (playerName) => {
    const lobbyID = Math.random().toString(36).substring(2, 7).toUpperCase();

    const playerID = socket.id;
    console.log("createLobby received:", lobbyID);
    const remainingM = monsters.map((m) => ({
      ...m,
      type: "monster" as const,
    }));
    const remainingI = items.map((i) => ({ ...i, type: "item" as const }));

    const newPlayer = setPlayer(socket.id, playerName);

    lobbies[lobbyID] = {
      host: playerID,
      gameStarted: false,
      currentRound: 0,
      players: {
        [socket.id]: newPlayer,
      },
      currentCard: null as any,
      remainingMonsters: remainingM,
      remainingItems: remainingI,
      roundTimer: ROUND_TIME_DURATION,
      nextRoundTimer: 0,
      messages: [],
      currenCardNameServer: "",
    };

    socket.join(lobbyID);

    socket.emit("lobbyCreated", {
      lobbyID,
      lobby: sendLobby(lobbyID),
      playerID: playerID,
    });
  });

  socket.on("lobbyJoined", ({ joinID, playerName }) => {
    const lobbyID = joinID;
    const lobby = lobbies[lobbyID];
    if (!lobby) {
      socket.emit("joinError", { message: "Lobby does not exist" });
      return;
    } else if (lobby.gameStarted) {
      socket.emit("startedAlreadyError", { message: "Game already started" });
      return;
    }
    const playerID = socket.id;
    const newPlayer = setPlayer(socket.id, playerName);
    lobbies[lobbyID].players[playerID] = newPlayer;

    socket.join(lobbyID);

    socket.emit("myselfJoinedLobby", {
      lobbyID,
      lobby: sendLobby(lobbyID),
      playerID,
    });

    socket.to(joinID).emit("otherPlayerJoinedLobby", {
      lobby: sendLobby(lobbyID),
    });
  });

  socket.on("startGame", ({ lobbyID }) => {
    const lobby = lobbies[lobbyID];
    console.log("Game Started on server with LobbyID: " + lobbyID);
    if (!lobby) return;
    else if (socket.id !== lobby.host) {
      socket.emit("startDenied", { message: "Only host can start" });
      return;
    } else if (Object.values(lobby.players).some((p) => p.isPlaying)) {
      socket.emit("notAllReadyError", { message: "Not all players are ready" });
      return;
    }

    Object.values(lobby.players).forEach((p) => (p.isPlaying = true));
    resetLobby(lobbyID);

    lobby.gameStarted = true;
    io.to(lobbyID).emit("gameStarted", {
      lobbyID: lobbyID,
      lobby: sendLobby(lobbyID),
    });
  });

  socket.on("renderGame", ({ lobbyID }) => {
    const lobby = lobbies[lobbyID];
    if (!lobby) return;
    startLobbyTimer(lobbyID);
    io.to(lobbyID).emit("startRender", {
      lobbyID: lobbyID,
      lobby: sendLobby(lobbyID),
    });
  });

  socket.on("checkAnswer", ({ lobbyID, answer }) => {
    const lobby = lobbies[lobbyID];
    const playerID = socket.id;
    const answerMult = isPlayCardNameCorrect(lobby, answer);
    if (answerMult != 0) {
      calcPlayerPoints(lobbyID, playerID, answerMult);
      lobbies[lobbyID].players[playerID].correctGuess = true;
      socket
        .to(lobbyID)
        .emit("correctAnswer", { lobbyID, lobby: sendLobby(lobbyID) });
      const goalName = lobby.currenCardNameServer;
      socket.emit("guessedCorrectName", { goalName });
      sendSysteMessage(lobbyID, playerID);

      for (const playerID in lobbies[lobbyID].players) {
        const player = lobbies[lobbyID].players[playerID];
        if (!player.correctGuess) return;
      }

      setTimeout(() => {
        if (lobby.roundTimer > 1) lobby.roundTimer = 1;
      }, 1000);
    } else socket.emit("wrongAnswer");
  });

  socket.on("newMessage", ({ lobbyID, playerID, message }) => {
    const lobby = lobbies[lobbyID];
    if (!lobby) return;

    const player = lobby.players[playerID];
    if (!player) return;

    const newMsg = {
      playerID,
      playerName: player.playerName,
      text: message,
      time: Date.now(),
    };

    lobby.messages.push(newMsg);
    io.to(lobbyID).emit("newMessage", { lobby: sendLobby(lobbyID) });
  });

  socket.on("backToLobby", ({ playerID, lobbyID }) => {
    const lobby = lobbies[lobbyID];
    if (!lobby) return;
    lobby.players[playerID].isPlaying = false;
    io.to(lobbyID).emit("updateLobbyStatus", { lobby: sendLobby(lobbyID) });
  });
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

function sendSysteMessage(lobbyID: string, playerID: string) {
  const lobby = lobbies[lobbyID];
  const player = lobby.players[playerID].playerName;

  const systemMessage = {
    playerID: "SYSTEM",
    playerName: "System",
    text: `${player} has given the right answer`,
    time: Date.now(),
  };

  lobby.messages.push(systemMessage);
  io.to(lobbyID).emit("newMessage", { lobby: sendLobby(lobbyID) });
}
function startRoundTimer(lobbyID: string) {
  const lobby = lobbies[lobbyID];

  if (roundIntervals[lobbyID]) {
    clearInterval(roundIntervals[lobbyID]);
  }

  lobby.roundTimer = ROUND_TIME_DURATION;
  io.to(lobbyID).emit("timerUpdate", {
    lobbyID,
    lobby: sendLobby(lobbyID),
    roundUpdate: false,
  });

  let revealed = lobby.currenCardNameServer.split("").map((c) => c === " ");
  let revealTick = 0;
  roundIntervals[lobbyID] = setInterval(() => {
    lobby.roundTimer--;
    revealTick++;
    if (revealTick % GLOBAL_REVEAL_TIMING === 0) {
      revealed = revealNextLetter(lobby, revealed);
    }
    io.to(lobbyID).emit("timerUpdate", {
      lobbyID,
      lobby: sendLobby(lobbyID),
      roundUpdate: false,
    });
    if (lobby.roundTimer <= 0) {
      clearInterval(roundIntervals[lobbyID]);
      delete roundIntervals[lobbyID];
      io.to(lobbyID).emit("roundFinished", {
        lobbyID,
        lobby: sendLobby(lobbyID),
      });
      startLobbyTimer(lobbyID);
    }
  }, 1000);
}

function endGame(lobbyID: string) {
  const lobby = lobbies[lobbyID];

  clearInterval(roundIntervals[lobbyID]);
  clearInterval(lobbyIntervals[lobbyID]);
  delete roundIntervals[lobbyID];
  delete lobbyIntervals[lobbyID];

  lobby.gameStarted = false;

  io.to(lobbyID).emit("gameEnded", { lobbyID, lobby: sendLobby(lobbyID) });
}

function resetLobby(lobbyID: string) {
  const lobby = lobbies[lobbyID];
  lobby.currentRound = 0;
  lobby.messages = [];

  for (const id in lobby.players) {
    lobby.players[id].Points = 0;
    lobby.players[id].correctGuess = false;
  }
}

function startLobbyTimer(lobbyID: string) {
  const lobby = lobbies[lobbyID];

  if (lobby.currentRound === GAME_ROUNDS) {
    endGame(lobbyID);
    return;
  }

  lobby.currentCard = getPlayCard(lobbyID);
  resetRound(lobbyID);

  if (lobbyIntervals[lobbyID]) {
    clearInterval(lobbyIntervals[lobbyID]);
  }

  let timeLeft = 3;
  lobby.nextRoundTimer = timeLeft;
  io.to(lobbyID).emit("timerUpdate", {
    lobbyID,
    lobby: sendLobby(lobbyID),
    roundUpdate: true,
  });

  lobbyIntervals[lobbyID] = setInterval(() => {
    timeLeft--;
    lobby.nextRoundTimer = timeLeft;
    io.to(lobbyID).emit("timerUpdate", {
      lobbyID,
      lobby: sendLobby(lobbyID),
      roundUpdate: true,
    });

    if (timeLeft <= 0) {
      clearInterval(lobbyIntervals[lobbyID]);
      delete lobbyIntervals[lobbyID];

      io.to(lobbyID).emit("nextRoundStart", {
        lobbyID,
        lobby: sendLobby(lobbyID),
      });
      startRoundTimer(lobbyID);
    }
  }, 1000);
}

function resetRound(lobbyID: string): void {
  const lobby = lobbies[lobbyID];
  for (const playerID in lobbies[lobbyID].players) {
    const player = lobbies[lobbyID].players[playerID];
    player.correctGuess = false;
  }
  lobby.nextRoundTimer = 0;
  lobby.roundTimer = 0;
  lobby.currentRound += 1;
}

function calcPlayerPoints(
  lobbyID: string,
  playerID: string,
  answerMult: number,
) {
  const lobby = lobbies[lobbyID];
  let rank = 0;
  for (const id in lobby.players) {
    const player = lobby.players[id];
    if (player.correctGuess) rank += 1;
  }
  if (rank === 0)
    lobby.players[playerID].Points += 50 * answerMult + lobby.roundTimer;
  else lobby.players[playerID].Points += 30 * answerMult + lobby.roundTimer;
}

function getPlayCard(lobbyID: string): PlayCard {
  const lobby = lobbies[lobbyID];

  if (lobby.remainingMonsters.length === 0) {
    lobby.remainingMonsters = monsters.map((m) => ({
      ...m,
      type: "monster" as const,
    }));
  }
  if (lobby.remainingItems.length === 0) {
    lobby.remainingItems = items.map((i) => ({ ...i, type: "item" as const }));
  }
  const itemWeight = Math.max(
    1,
    Math.round(lobby.remainingMonsters.length / lobby.remainingItems.length),
  );

  const total =
    lobby.remainingMonsters.length + lobby.remainingItems.length * itemWeight;

  const randomIndex = Math.floor(Math.random() * total);

  let nextPlayCard: PlayCard;
  if (randomIndex < lobby.remainingMonsters.length) {
    nextPlayCard = { ...lobby.remainingMonsters[randomIndex] };
    lobby.remainingMonsters.splice(randomIndex, 1);
  } else {
    const itemIndex = Math.min(
      lobby.remainingItems.length - 1,
      Math.floor((randomIndex - lobby.remainingMonsters.length) / itemWeight),
    );
    nextPlayCard = { ...lobby.remainingItems[itemIndex] };
    lobby.remainingItems.splice(itemIndex, 1);
  }

  const realImage = nextPlayCard.image.split("/").pop()!;
  const key = Math.random().toString(36).substring(2, 10);
  imageMap[key] = realImage;
  nextPlayCard.image = key;
  lobby.currenCardNameServer = nextPlayCard.name;
  nextPlayCard.name = buildHiddenName(lobby.currenCardNameServer, []);

  return nextPlayCard;
}

function revealNextLetter(lobby: Lobby, revealed: boolean[]) {
  const realName = lobby.currenCardNameServer;

  const hiddenIndexes = revealed
    .map((v, i) => (!v && realName[i] !== " " ? i : -1))
    .filter((i) => i !== -1);

  if (hiddenIndexes.length === 0) return revealed;

  const rand = hiddenIndexes[Math.floor(Math.random() * hiddenIndexes.length)];
  revealed[rand] = true;

  lobby.currentCard.name = buildHiddenName(
    realName,
    revealed.map((v, i) => (v ? i : -1)).filter((i) => i !== -1),
  );

  return revealed;
}

function buildHiddenName(name: string, revealed: number[]): string {
  return name
    .split("")
    .map((c, i) =>
      c === " " ? "\u00A0\u00A0" : revealed.includes(i) ? c : "_",
    )
    .join(" ");
}

function isPlayCardNameCorrect(lobby: Lobby, playerAnswer: string): number {
  const answer = playerAnswer.toLowerCase().trim();
  const rawPlayCardName = lobby.currenCardNameServer.toLowerCase().trim();
  if (answer === rawPlayCardName) {
    return 3;
  }

  const cleanedPlaycard = rawPlayCardName
    .toLowerCase()
    .replace(/\[.*?\]\s*/g, "")
    .trim();
  console.log("Claned Card Name " + cleanedPlaycard)
  if (answer === cleanedPlaycard) {
    return 2;
  }

  return 0;
}

function sendLobby(lobbyID: string) {
  const lobby = lobbies[lobbyID];
  const { currenCardNameServer, ...safeLobby } = lobby;
  return safeLobby;
}

httpServer.listen(3001, () => {
  console.log("🚀 Server running on port 3001");
});
