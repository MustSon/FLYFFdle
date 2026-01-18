import GameArea from "./gameArea";
import GameChat from "./gameChat";
import { useState, useEffect, useRef } from "react";
import type { Lobby } from "../types";
import { socket } from "../socket";
import { Scoreboard } from "./scoreboard";

export default function GameScreen({
  playerID,
  handleBackToLobby,
}: {
  playerID: string;
  handleBackToLobby: () => void;
}) {
  const [gameStarted, setGameStarted] = useState(false);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [lobbyID, setLobbyID] = useState("");
  const [answer, setAnswer] = useState("");
  const [wrongAnswer, setWrongAnswer] = useState(false);
  const [roundFinished, setRoundFinished] = useState(false);
  const timerSound = useRef<HTMLAudioElement | null>(null);
  const courrectChoiceSound = useRef<HTMLAudioElement | null>(null);
  const [gameEnded, setGameEnded] = useState(false);
  const [correctGuessedName, setCorrectGuessedName] = useState("");
  const [musicOn, setMusicOn] = useState(true);
  const bgMusic = useRef<HTMLAudioElement | null>(null);

useEffect(() => {
  bgMusic.current = new Audio("sm_field.mp3");
  timerSound.current = new Audio("clocksound.mp3");
  courrectChoiceSound.current = new Audio("correct_choice_sound.mp3");

  bgMusic.current.volume = 0.03;
  bgMusic.current.loop = true;
  bgMusic.current.play();

  return () => {
    bgMusic.current?.pause();
  };
}, []);


useEffect(() => {
  if (!bgMusic.current) return;

  if (musicOn) {
    bgMusic.current.play();
  } else {
    bgMusic.current.pause();
  }
}, [musicOn]);

  const onStartRender = ({
    lobbyID,
    lobby,
  }: {
    lobbyID: string;
    lobby: Lobby;
  }) => {
    setLobby(lobby);
    setLobbyID(lobbyID);
    setGameStarted(true);
  };

  const checkAnswer = () => {
    if (!answer) return;
    socket.emit("checkAnswer", { lobbyID, answer });
    setAnswer("");
  };

  const onCorrectAnswer = ({
    lobbyID,
    lobby,
  }: {
    lobbyID: string;
    lobby: Lobby;
  }) => {
    setLobby(lobby);
    courrectChoiceSound.current?.play();
  };

  const onWrongAnswer = () => {
    setWrongAnswer(true);
    setTimeout(() => {
      setWrongAnswer(false);
    }, 200);
  };

  const onRoundFinished = ({
    lobbyID,
    lobby,
  }: {
    lobbyID: string;
    lobby: Lobby;
  }) => {
    setLobby(lobby);
    setRoundFinished(true);
  };

  const onNextRoundStart = ({
    lobbyID,
    lobby,
  }: {
    lobbyID: string;
    lobby: Lobby;
  }) => {
    setLobby(lobby);
    setRoundFinished(false);
    setAnswer("");
  };

  const onTimerUpdate = ({
    lobbyID,
    lobby,
    roundUpdate,
  }: {
    lobbyID: string;
    lobby: Lobby;
    roundUpdate: boolean;
  }) => {
    setLobby(lobby);
    if (roundUpdate) timerSound.current?.play();
  };

  const sendMessage = (message: string) => {
    socket.emit("newMessage", { lobbyID, playerID, message });
  };

  const onNewMessage = ({ lobby }: { lobby: Lobby }) => {
    setLobby(lobby);
  };

  const onGameEnded = ({ lobby }: { lobby: Lobby }) => {
    setLobby(lobby);
    setGameEnded(true);
  };

  const onGuessedCorrectName = ({ goalName }: { goalName: string }) => {
    courrectChoiceSound.current?.play();
    setCorrectGuessedName(goalName);
  };

  useEffect(() => {
    socket.on("startRender", onStartRender);
    socket.on("correctAnswer", onCorrectAnswer);
    socket.on("wrongAnswer", onWrongAnswer);
    socket.on("roundFinished", onRoundFinished);
    socket.on("nextRoundStart", onNextRoundStart);
    socket.on("timerUpdate", onTimerUpdate);
    socket.on("newMessage", onNewMessage);
    socket.on("gameEnded", onGameEnded);
    socket.on("guessedCorrectName", onGuessedCorrectName);

    return () => {
      socket.off("startRender", onStartRender);
      socket.off("correctAnswer", onCorrectAnswer);
      socket.off("wrongAnswer", onWrongAnswer);
      socket.off("roundFinished", onRoundFinished);
      socket.off("nextRoundStart", onNextRoundStart);
      socket.off("timerUpdate", onTimerUpdate);
      socket.off("newMessage", onNewMessage);
      socket.off("gameEnded", onGameEnded);
      socket.off("guessedCorrectName", onGuessedCorrectName);
    };
  }, []);

  if (gameStarted && lobby) {
    return (
      <>
        <div style={{ fontSize: 20,position: "fixed", top: 10, left: 10 }}>
          <label>
            <input
              type="checkbox"
              checked={musicOn}
              onChange={(e) => {
                setMusicOn(e.target.checked);
                if (!e.target.checked) bgMusic.current?.pause();
              }}
            />
            Music
          </label>
        </div>

        <GameArea
          lobby={lobby}
          playerID={playerID}
          onCheckAnswer={checkAnswer}
          answer={answer}
          wrongAnswer={wrongAnswer}
          setAnswer={setAnswer}
          roundFinished={roundFinished}
          gameEnded={gameEnded}
          handleBackToLobby={handleBackToLobby}
          correctGuessedName={correctGuessedName}
        />

        <GameChat lobby={lobby} onSendMessage={sendMessage} />

        <Scoreboard lobby={lobby} playerID={playerID} />
      </>
    );
  }
}
