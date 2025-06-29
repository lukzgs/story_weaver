
export type Player = {
  id: string;
  name: string;
  score: number;
  isStoryteller?: boolean;
  avatar?: string;
};

export type Card = {
  id: string;
  imageUrl: string;
  description: string;
};

export type SubmittedCard = {
  playerId: string;
  card: Card;
};

export type GameSettings = {
  maxScore: number;
  maxRounds: number;
};

export type Game = {
    id: string;
    hostId: string;
    players: Player[];
    spectators?: Player[];
    status: 'lobby' | 'playing' | 'finished';
    gameCode: string;
    settings?: GameSettings;
    prompt?: string;
    submittedCards?: SubmittedCard[];
};
