import type { Monster } from "../types";
import type { Lobby } from "../types";
import "./gamearea.css";
import { useState, useEffect } from "react";
const SERVER_URL = import.meta.env.VITE_SERVER_URL;

type GameAreaProps = {
  lobby: Lobby;
  playerID: string;
  onCheckAnswer: (answer: string) => void;
  answer: string;
  wrongAnswer: boolean;
  setAnswer: (s: string) => void;
  roundFinished: boolean;
  gameEnded: boolean;
  handleBackToLobby: () => void;
  correctGuessedName: string;
};

export default function GameArea({
  lobby,
  playerID,
  onCheckAnswer,
  answer,
  wrongAnswer,
  setAnswer,
  roundFinished,
  gameEnded,
  handleBackToLobby,
  correctGuessedName,
}: GameAreaProps) {
  const imgUrl =
    lobby.currentCard.type === "monster"
      ? `${SERVER_URL}/monster/${lobby.currentCard.image}`
      : `${SERVER_URL}/item/${lobby.currentCard.image}`;

  const onBackToLobby = () => {
    handleBackToLobby();
  };

  if (gameEnded) {
    return (
      <div className="gs">
        <div className="generalFont">Game Over</div>
        <div className="roundFont">Final Score</div>

        {Object.values(lobby.players)
          .sort((a, b) => b.Points - a.Points)
          .map((p, i) => (
            <div
              key={p.player_id}
              className="generalFont"
              style={{ fontSize: "2.5rem" }}
            >
              {i + 1}. {p.playerName} – {p.Points}
            </div>
          ))}
        <button className="btn" onClick={onBackToLobby}>
          Back to Lobby
        </button>
      </div>
    );
  }
  return (
    <>
      {lobby.nextRoundTimer > 0 && (
        <div className="gs">
          <div className="generalFont">TIME: {lobby.nextRoundTimer}</div>
        </div>
      )}

      {lobby.nextRoundTimer == 0 && !roundFinished && (
        <div className="gs">
          <div className="roundFont">Round:{lobby.currentRound}</div>
          <div className="generalFont">Do you know the name?</div>

          {!roundFinished && (
            <div>
              <div
                className="generalFont"
                style={{ color: lobby.roundTimer < 10 ? "red" : "#0e8bb1" }}
              >
                {lobby.roundTimer}
              </div>

              <div className="underscore_font">
                {lobby.players[playerID]?.correctGuess
                  ? correctGuessedName
                  : lobby.currentCard.name}
              </div>
              <div className="level_font">Level {lobby.currentCard.level}</div>
              <div className="monPicture">
                <img
                  className={
                    wrongAnswer ? "monsterImage wrong" : "monsterImage"
                  }
                  src={`${imgUrl}`}
                />
              </div>
            </div>
          )}

          {!lobby.players[playerID]?.correctGuess && !roundFinished && (
            <div>
              <input
                style={{ fontFamily: "Comic Sans MS" }}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onCheckAnswer(answer)}
              />
            </div>
          )}

          {lobby.players[playerID]?.correctGuess && !roundFinished && (
            <div>
              <div className="generalFont">Correct!</div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
