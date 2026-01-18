export type Player = {
  player_id: string;
  playerName: string;
  isPlaying: boolean;
  Points: number;
  correctGuess: boolean;
};

export type Lobby = {
  host: string;
  gameStarted: boolean;
  currentRound: number;
  players: Record<string, Player>;
  currentCard: Monster | Item;
  remainingMonsters: Monster[];
  roundTimer: number;
  nextRoundTimer: number;
  messages: Message[];
};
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
export type Message = {
  playerID: string;
  playerName: string;
  text: string;
  time: number;
};
