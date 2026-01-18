import { useState, useEffect, useRef } from "react";

import "./index.css";
import type { Lobby } from "./components/types";
import flyffLogo from "./assets/flyff_logo.png";
import { socket } from "./components/socket";
import GameScreen from "./components/game/gamescreen";

function App() {
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [lobbyID, setLobbyId] = useState("");
  const [playerID, setPlayerID] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [gameStarted, setGameStarted] = useState(false);
  const [joinID, setJoinID] = useState("");


  const createLobby = () => {
    if (!playerName || playerName.length < 4) {
      alert("Please choose a name with atleast 4 symbols");
      return;
    }
    socket.emit("createLobby", playerName);
  };

  const joinLobby = () => {
    if (!playerName || playerName.length < 4) {
      alert("Please choose a name with atleast 4 symbols");
      return;
    }
    socket.emit("lobbyJoined", { joinID, playerName });
  };
  const onLobbyCreated = ({
    lobbyID,
    lobby,
    playerID,
  }: {
    lobbyID: string;
    lobby: Lobby;
    playerID: string;
  }) => {
    setLobbyId(lobbyID);
    setLobby(lobby);
    setPlayerID(playerID);
  };

  const onOtherPlayerJoinedLobby = ({ lobby }: { lobby: Lobby }) => {
    setLobby(lobby);
  };

  const onMyselfJoinedLobby = ({
    lobbyID,
    lobby,
    playerID,
  }: {
    lobbyID: string;
    lobby: Lobby;
    playerID: string;
  }) => {
    setLobbyId(lobbyID);
    setLobby(lobby);
    setPlayerID(playerID);
  };
  const onGameStarted = ({
    lobbyID,
    lobby,
  }: {
    lobbyID: string;
    lobby: Lobby;
  }) => {
    setLobby(lobby);
    setGameStarted(true);
    socket.emit("renderGame", { lobbyID });
  };

  const startGame = () => {
    socket.emit("startGame", { lobbyID });
  };
  const onJoinError = ({ message }: { message: string }) => {
    alert(message);
  };

  const onStartedAlreadyError = ({ message }: { message: string }) => {
    alert(message);
  };

  const handleBackToLobby = () => {
    setGameStarted(false);
    socket.emit("backToLobby", { lobbyID, playerID });
  };

  const onNotAllReadyError = ({ message }: { message: string }) => {
    alert(message);
  };
  const onUpdateLobbyStatus = ({ lobby }: { lobby: Lobby }) => {
    setLobby(lobby);
  };

  useEffect(() => {
    socket.on("lobbyCreated", onLobbyCreated);
    socket.on("otherPlayerJoinedLobby", onOtherPlayerJoinedLobby);
    socket.on("myselfJoinedLobby", onMyselfJoinedLobby);
    socket.on("gameStarted", onGameStarted);
    socket.on("joinError", onJoinError);
    socket.on("startedAlreadyError", onStartedAlreadyError);
    socket.on("notAllReadyError", onNotAllReadyError);
    socket.on("updateLobbyStatus", onUpdateLobbyStatus);

    return () => {
      socket.off("lobbyCreated", onLobbyCreated);
      socket.off("otherPlayerJoinedLobby", onOtherPlayerJoinedLobby);
      socket.off("myselfJoinedLobby", onMyselfJoinedLobby);
      socket.off("gameStarted", onGameStarted);
      socket.off("joinError", onJoinError);
      socket.off("startedAlreadyError", onStartedAlreadyError);
      socket.off("notAllReadyError", onNotAllReadyError);
      socket.off("updateLobbyStatus", onUpdateLobbyStatus);
    };
  }, []);

  if (gameStarted && lobby) {
    return (
      <GameScreen playerID={playerID} handleBackToLobby={handleBackToLobby} />
    );
  }
  /// Startpanel & Lobby
  if (!lobby) {
    return (
      <div className="page">
        <img src={flyffLogo} alt="flyffdle Logo" className="logo" />
        <div className="title">FLYFFdle</div>
        <div>
          <input
            placeholder="Name"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
          />
        </div>
        <div className="button_row_1">
          <button
            className="btn"
            onClick={() => {
              createLobby();
            }}
          >
            Create Lobby
          </button>
          <input
            placeholder="Lobby ID"
            value={joinID}
            onChange={(e) => setJoinID(e.target.value.toUpperCase())}
          />
          <button
            className="btn"
            onClick={() => {
              joinLobby();
            }}
          >
            Join Lobby
          </button>
        </div>
      </div>
    );
  }
  if (lobby) {
    return (
      <div className="page">
        <h1 className="title">Lobby</h1>
        <p className="lobbyID">
          Lobby ID: <b>{lobbyID}</b>
        </p>
        <div className="playerListLobby">
          Players:
          {Object.values(lobby.players).map((player) => (
            <div key={player.player_id}>
              {player.player_id === lobby.host
                ? `${player.playerName} [HOST]`
                : player.playerName}
              {player.isPlaying ? " (Not ready)" : " (Ready)"}
            </div>
          ))}
        </div>
        {lobby.host == playerID && (
          <button
            className="btn"
            onClick={() => {
              startGame();
            }}
          >
            {" "}
            Start Game
          </button>
        )}
      </div>
    );
  }
}
export default App;
