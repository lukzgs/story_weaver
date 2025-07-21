
export type Player = {
  id: string;
  name: string;
  score: number;
  isStoryteller?: boolean;
  storytellerCount?: number;
  avatar?: string;
  avatarColor?: string;
  hand?: Card[];
  isBot?: boolean;
};

export type Card = {
  id:string;
  imageUrl: string;
};

export type SubmittedCard = {
  playerId: string;
  card: Card;
};

export type Vote = {
  voterId: string; // The player who voted
  votedCardPlayerId: string; // The owner of the card that was voted for
};

export type GameSettings = {
  maxScore: number;
  maxRounds: number;
  roundsAsStoryteller: number;
  useMaxScore: boolean;
  useMaxRounds: boolean;
  useRoundsAsStoryteller: boolean;
  noNewCardsMode: boolean;
  storytellerSeesAll?: boolean;
  timerMode?: boolean;
  roundDuration?: number;
};

export type Game = {
    id: string;
    hostId: string;
    players: Player[];
    spectators?: Player[];
    status: 'lobby' | 'playing' | 'finished';
    roundState?: 'STORYTELLER_PROMPT' | 'PLAYER_SUBMISSIONS' | 'VOTING' | 'REVEAL';
    gameCode: string;
    settings?: GameSettings;
    prompt?: string;
    submittedCards?: SubmittedCard[];
    votes?: Vote[];
    roundPoints?: { [playerId: string]: number };
    readyForNextRound?: string[];
    deck?: string[]; // Array of card IDs remaining in the deck
    currentRound?: number;
    roundEndTime?: string | null;
    expireAt?: any; // Field for Firestore TTL policy
};
