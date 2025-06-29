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

export type Game = {
    id: string;
    hostId: string;
    players: Player[];
    status: 'lobby' | 'playing' | 'finished';
    gameCode: string;
};
