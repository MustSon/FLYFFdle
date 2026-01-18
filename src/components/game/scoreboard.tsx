import "./scoreboard.css";
import type { Lobby } from "../types";

interface ScoreboardProps {
  lobby: Lobby;
  playerID: string;
}

export const Scoreboard = ({ lobby, playerID }: ScoreboardProps) => {
  const sortedScores = Object.values(lobby.players).sort(
    (a, b) => b.Points - a.Points,
  );

  return (
    <div className="scoreboard">
      <h3>Scoreboard</h3>

      <div className="score-list">
        {sortedScores.map((player, index) => (
          <div
            key={player.player_id}
            className={`score-player ${
              player.player_id === playerID ? "current-player" : ""
            }`}
          >
            <div className="player-indicator"></div>

            <div className="player-rank">{index + 1}</div>

            <div className="player-name">{player.playerName}</div>

            <div className="player-score">{player.Points}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
