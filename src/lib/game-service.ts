'use server';
import { db, admin } from './firebase-admin';
import type * as adminTypes from 'firebase-admin';
import type { Player, Game, GameSettings, Card, SubmittedCard, Vote } from './types';
import { fullDeck } from './card-deck';
import { shuffleArray } from './utils';

const AVATAR_COLORS = [
    'bg-red-400', 'bg-blue-400', 'bg-green-400', 'bg-yellow-400', 'bg-indigo-400', 'bg-pink-400', 
    'bg-purple-400', 'bg-teal-400', 'bg-orange-400', 'bg-cyan-400', 'bg-lime-400', 'bg-rose-400'
];

const CARDS_PER_HAND = 6;

/**
 * Generates a unique 4-character game code.
 * It ensures the code is not already in use.
 * @returns {Promise<string>} A unique game code.
 */
async function generateUniqueGameCode(): Promise<string> {
    let gameCode = '';
    let codeExists = true;
    while (codeExists) {
        gameCode = Math.random().toString(36).substring(2, 6).toLowerCase();
        const gameRef = db.collection('games').doc(gameCode);
        const gameSnap = await gameRef.get();
        codeExists = gameSnap.exists;
    }
    return gameCode;
}

/**
 * Creates a new game in Firestore.
 * @param {Player} host - The player creating the game.
 * @returns {Promise<string>} The ID of the newly created game.
 */
export async function createGame(host: Player): Promise<string> {
    const gameId = await generateUniqueGameCode();

    const hostPlayer: Player = {
        id: host.id,
        name: host.name,
        score: 0,
        avatarColor: AVATAR_COLORS[0],
        storytellerCount: 0,
    };

    const expirationDate = new Date();
    expirationDate.setHours(expirationDate.getHours() + 48); // Games will expire in 48 hours by default

    const newGame: Game = {
        id: gameId,
        hostId: hostPlayer.id,
        players: [hostPlayer],
        spectators: [],
        status: 'lobby',
        gameCode: gameId,
        settings: {
            maxScore: 30,
            maxRounds: 10,
            roundsAsStoryteller: 2,
            useMaxScore: true,
            useMaxRounds: false,
            useRoundsAsStoryteller: false,
            noNewCardsMode: false,
            storytellerSeesAll: false,
        },
        deck: [],
        expireAt: admin.firestore.Timestamp.fromDate(expirationDate),
    };

    try {
        await db.collection('games').doc(gameId).set(newGame);
        return gameId;
    } catch (error) {
        console.error("Error creating game:", error);
        throw new Error("Could not create game in the database.");
    }
}

/**
 * Adds a player or spectator to an existing game.
 * @param {string} gameId - The ID of the game to join.
 * @param {Player} player - The user joining the game.
 * @returns {Promise<void>}
 */
export async function joinGame(gameId: string, player: Player): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) {
                throw new Error("Game not found.");
            }

            const gameData = gameSnap.data() as Game;

            const playerExists = gameData.players.some(p => p.id === player.id);
            const spectatorExists = gameData.spectators?.some(s => s.id === player.id);
            if (playerExists || spectatorExists) {
                // User is already in the game, no need to do anything.
                return;
            }

            const totalParticipants = gameData.players.length + (gameData.spectators?.length ?? 0);
            if (totalParticipants >= 12) {
                throw new Error("Game is full.");
            }
            
            const usedColors = gameData.players.map(p => p.avatarColor);
            const availableColor = AVATAR_COLORS.find(c => !usedColors.includes(c)) || AVATAR_COLORS[totalParticipants % AVATAR_COLORS.length];

            const newPlayerWithColor: Player = {
                ...player,
                avatarColor: availableColor,
                storytellerCount: 0,
            };

            if (gameData.status === 'lobby') {
                transaction.update(gameRef, { players: admin.firestore.FieldValue.arrayUnion(newPlayerWithColor) });
            } else if (gameData.status === 'playing') {
                transaction.update(gameRef, { spectators: admin.firestore.FieldValue.arrayUnion(newPlayerWithColor) });
            } else {
                throw new Error("This game has finished.");
            }
        });
    } catch (error) {
        console.error("Error joining game:", error);
        throw error instanceof Error ? error : new Error("Could not join game.");
    }
}


/**
 * Retrieves a game document from Firestore.
 * @param {string} gameId - The ID of the game to retrieve.
 * @returns {Promise<Game | null>} The game data or null if not found.
 */
export async function getGame(gameId: string): Promise<Game | null> {
    const gameRef = db.collection('games').doc(gameId.toLowerCase());
    const gameSnap = await gameRef.get();

    if (gameSnap.exists) {
        const gameData = gameSnap.data() as Game;
        // Firestore Timestamps are not serializable and cannot be passed from Server to Client Components.
        // We convert it to a serializable format (ISO string) before returning.
        if (gameData.expireAt && typeof gameData.expireAt.toDate === 'function') {
            gameData.expireAt = gameData.expireAt.toDate().toISOString();
        }
        return gameData;
    } else {
        return null;
    }
}

/**
 * Starts the game by changing its status, shuffling the deck, and dealing hands.
 * @param {string} gameId - The ID of the game to start.
 */
export async function startGame(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");

            const gameData = gameSnap.data() as Game;
            if (gameData.players.length < 3) throw new Error("A minimum of 3 players is required.");
            if (gameData.settings?.noNewCardsMode && gameData.players.length > 6) {
                throw new Error("Fixed Hand Mode only supports up to 6 players.");
            }

            // 1. Shuffle the deck multiple times for better randomness
            let shuffledDeck = shuffleArray(shuffleArray(shuffleArray([...fullDeck])));

            // 2. Deal hands and initialize storyteller counts
            const playersWithHands = gameData.players.map(player => {
                const hand = shuffledDeck.splice(0, CARDS_PER_HAND);
                return { ...player, hand, storytellerCount: 0 };
            });

            // 3. Assign first storyteller
            const storytellerIndex = playersWithHands.findIndex(p => p.id === gameData.hostId);
            const updatedPlayers = playersWithHands.map((p, index) => ({
                ...p,
                isStoryteller: index === storytellerIndex
            }));

            // 4. Update game document
            transaction.update(gameRef, {
                status: 'playing',
                roundState: 'STORYTELLER_PROMPT',
                currentRound: 1,
                players: updatedPlayers,
                deck: shuffledDeck.map(card => card.id), // The rest of the deck
                prompt: '',
                submittedCards: [],
                votes: [],
                readyForNextRound: [],
                roundPoints: {},
            });
        });
    } catch (error) {
        console.error("Error starting game: ", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not start game.");
    }
}

/**
 * Updates the game settings.
 * @param {string} gameId - The ID of the game to update.
 * @param {Partial<GameSettings>} settings - The settings to update.
 */
export async function updateGameSettings(gameId: string, settings: Partial<GameSettings>): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    const updateData: { [key: string]: any } = {};

    Object.keys(settings).forEach(key => {
        const typedKey = key as keyof GameSettings;
        if (settings[typedKey] !== undefined) {
            updateData[`settings.${typedKey}`] = settings[typedKey];
        }
    });

    if (Object.keys(updateData).length > 0) {
        try {
            await gameRef.update(updateData);
        } catch (error) {
            console.error("Error updating game settings:", error);
            throw new Error("Could not update game settings.");
        }
    }
}


/**
 * Submits the storyteller's prompt and card. The card is removed from their hand.
 * @param {string} gameId - The ID of the game to update.
 * @param {string} storytellerId - The ID of the storyteller.
 * @param {string} prompt - The prompt for the current round.
 * @param {Card} card - The card chosen by the storyteller.
 */
export async function submitPrompt(gameId: string, storytellerId: string, prompt: string, card: Card): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");
            
            const gameData = gameSnap.data() as Game;
            const { players } = gameData;
            
            // Remove the card from the storyteller's hand
            const updatedPlayers = players.map(p => {
                if (p.id === storytellerId) {
                    const newHand = p.hand?.filter(c => c.id !== card.id) || [];
                    return { ...p, hand: newHand };
                }
                return p;
            });

            const submittedCard: SubmittedCard = { playerId: storytellerId, card };
            
            transaction.update(gameRef, {
                prompt: prompt,
                submittedCards: admin.firestore.FieldValue.arrayUnion(submittedCard),
                roundState: 'PLAYER_SUBMISSIONS',
                players: updatedPlayers,
            });
        });
    } catch (error) {
        console.error("Error submitting prompt:", error);
        throw new Error("Could not submit prompt.");
    }
}

/**
 * Submits a player's card. The card is removed from their hand.
 * @param {string} gameId - The ID of the game.
 * @param {string} playerId - The ID of the player.
 * @param {Card} card - The card being submitted.
 */
export async function submitPlayerCard(gameId: string, playerId: string, card: Card): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");

            const gameData = gameSnap.data() as Game;
            const { players, submittedCards = [] } = gameData;

            // Remove card from player's hand
            const updatedPlayers = players.map(p => {
                if (p.id === playerId) {
                    const newHand = p.hand?.filter(c => c.id !== card.id) || [];
                    return { ...p, hand: newHand };
                }
                return p;
            });

            const submittedCard: SubmittedCard = { playerId, card };
            const updatedSubmittedCards = [...submittedCards, submittedCard];
            
            const updates: { [key: string]: any } = {
                submittedCards: updatedSubmittedCards,
                players: updatedPlayers,
            };

            // If all players have submitted, move to voting phase
            if (updatedSubmittedCards.length === gameData.players.length) {
                updates.roundState = 'VOTING';
            }

            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error submitting player card:", error);
        throw new Error("Could not submit card.");
    }
}

/**
 * Calculates the points for the current round based on votes.
 * @param game The current game data object.
 * @returns A map of player IDs to the points they earned in the round.
 */
function calculateRoundPoints(game: Game): { [playerId: string]: number } {
    const { players, submittedCards = [], votes = [] } = game;
    const storyteller = players.find(p => p.isStoryteller);

    // Ensure we have all the data needed before calculating
    if (!storyteller || submittedCards.length < players.length || !votes.length) {
        return {};
    }

    const storytellerCard = submittedCards.find(c => c.playerId === storyteller.id);
    if (!storytellerCard) {
        return {};
    }

    const points = new Map<string, number>(players.map(p => [p.id, 0]));
    const nonStorytellers = players.filter(p => !p.isStoryteller);
    const correctVotes = votes.filter(v => v.votedCardPlayerId === storyteller.id);

    const everyoneGuessed = correctVotes.length === nonStorytellers.length;
    const noOneGuessed = correctVotes.length === 0;

    if (everyoneGuessed || noOneGuessed) {
        nonStorytellers.forEach(p => points.set(p.id, (points.get(p.id) || 0) + 2));
    } else {
        points.set(storyteller.id, (points.get(storyteller.id) || 0) + 3);
        correctVotes.forEach(vote => points.set(vote.voterId, (points.get(vote.voterId) || 0) + 3));
    }

    nonStorytellers.forEach(player => {
        const votesForTheirCard = votes.filter(v => v.votedCardPlayerId === player.id).length;
        points.set(player.id, (points.get(player.id) || 0) + votesForTheirCard);
    });

    return Object.fromEntries(points);
}


/**
 * Submits a vote for a card.
 * @param gameId The ID of the game.
 * @param voterId The ID of the player voting.
 * @param votedForPlayerId The ID of the player who owns the card being voted for.
 */
export async function submitVote(gameId: string, voterId: string, votedForPlayerId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");
            
            const gameData = gameSnap.data() as Game;
            const { players, votes = [] } = gameData;
            const storyteller = players.find(p => p.isStoryteller);

            if (voterId === storyteller?.id) throw new Error("Storyteller cannot vote.");
            if (voterId === votedForPlayerId) throw new Error("You cannot vote for your own card.");
            if (votes.some(v => v.voterId === voterId)) throw new Error("You have already voted.");

            const newVote: Vote = { voterId, votedCardPlayerId: votedForPlayerId };
            const updatedVotes = [...votes, newVote];
            
            const updates: { [key: string]: any } = {
                votes: updatedVotes
            };

            const nonStorytellers = players.filter(p => !p.isStoryteller);
            if (updatedVotes.length === nonStorytellers.length) {
                updates.roundState = 'REVEAL';
                // Calculate points as we transition to the REVEAL phase
                const gameForScoring = { ...gameData, votes: updatedVotes };
                updates.roundPoints = calculateRoundPoints(gameForScoring);
            }

            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error submitting vote:", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not submit vote.");
    }
}

/**
 * Removes a player or spectator from a game, handling all game state side effects.
 * @param {string} gameId - The ID of the game to leave.
 * @param {string} userId - The ID of the user leaving.
 */
export async function leaveGame(gameId: string, userId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) return; // Game doesn't exist.

            const game = gameSnap.data() as Game;

            const playerIndex = game.players.findIndex(p => p.id === userId);
            if (playerIndex === -1) {
                // User is not a player, maybe a spectator or already left.
                const updatedSpectators = game.spectators?.filter(s => s.id !== userId) ?? [];
                if (updatedSpectators.length !== (game.spectators?.length ?? 0)) {
                    transaction.update(gameRef, { spectators: updatedSpectators });
                }
                return;
            }

            // --- From here, we know the user is a player ---
            const leavingPlayer = game.players[playerIndex];
            const remainingPlayersRaw = game.players.filter(p => p.id !== userId);

            // If game becomes too small after player leaves, end it.
            if (game.status === 'playing' && remainingPlayersRaw.length < 3) {
                const expirationDate = new Date();
                expirationDate.setDate(expirationDate.getDate() + 1);
                transaction.update(gameRef, {
                    status: 'finished',
                    players: remainingPlayersRaw,
                    prompt: '', submittedCards: [], votes: [], roundPoints: {}, readyForNextRound: [],
                });
                return;
            }

            // If game is in lobby or already finished, just remove the player.
            if (game.status !== 'playing') {
                transaction.update(gameRef, { players: remainingPlayersRaw });
                return;
            }

            // --- Game is 'playing', handle the active round ---
            
            // Case 1: The Storyteller leaves. The round is aborted and a new one starts.
            if (leavingPlayer.isStoryteller) {
                // Determine the next storyteller based on the original player order
                const originalPlayerIds = game.players.map(p => p.id);
                let nextStorytellerId = '';
                for (let i = 1; i < originalPlayerIds.length; i++) {
                    const nextIndex = (playerIndex + i) % originalPlayerIds.length;
                    const potentialNextId = originalPlayerIds[nextIndex];
                    if (remainingPlayersRaw.some(p => p.id === potentialNextId)) {
                        nextStorytellerId = potentialNextId;
                        break;
                    }
                }

                // Fallback if no next storyteller is found (e.g., only one player left)
                if (!nextStorytellerId && remainingPlayersRaw.length > 0) {
                    nextStorytellerId = remainingPlayersRaw[0].id;
                }

                const updatedPlayers = remainingPlayersRaw.map(p => ({
                    ...p,
                    isStoryteller: p.id === nextStorytellerId
                }));

                transaction.update(gameRef, {
                    players: updatedPlayers,
                    roundState: 'STORYTELLER_PROMPT',
                    prompt: '',
                    submittedCards: [],
                    votes: [],
                    roundPoints: {},
                    readyForNextRound: [],
                });
                return;
            }
            
            // Case 2: A regular player leaves. Clean up their submissions, votes, and ready status.
            const updates: { [key: string]: any } = { players: remainingPlayersRaw };
            const remainingNonStorytellers = remainingPlayersRaw.filter(p => !p.isStoryteller);

            const submittedCards = game.submittedCards?.filter(sc => sc.playerId !== userId) ?? [];
            updates.submittedCards = submittedCards;

            const votes = game.votes?.filter(v => v.voterId !== userId) ?? [];
            updates.votes = votes;

            if (game.roundState === 'PLAYER_SUBMISSIONS') {
                if (submittedCards.length === remainingPlayersRaw.length) {
                    updates.roundState = 'VOTING';
                }
            } else if (game.roundState === 'VOTING') {
                if (votes.length === remainingNonStorytellers.length) {
                    updates.roundState = 'REVEAL';
                    const tempGameForScoring: Game = { ...game, players: remainingPlayersRaw, votes, submittedCards };
                    updates.roundPoints = calculateRoundPoints(tempGameForScoring);
                }
            } else if (game.roundState === 'REVEAL') {
                const remainingReadyPlayers = game.readyForNextRound?.filter(id => id !== userId) ?? [];

                if (remainingReadyPlayers.length === remainingPlayersRaw.length) {
                    // All remaining players are ready. Advance the round.
                    await advanceToNextRound(transaction, gameRef, { ...game, players: remainingPlayersRaw });
                    return; // advanceToNextRound handles the transaction update, so we return early.
                } else {
                    // Not everyone is ready yet, so just update the ready list.
                    updates.readyForNextRound = remainingReadyPlayers;
                }
            }
            
            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error leaving game:", error);
        throw error instanceof Error ? error : new Error("Could not leave the game.");
    }
}


/**
 * Calculates scores, deals new cards, and sets up the next round.
 * @param transaction The Firestore transaction object.
 * @param gameRef The reference to the game document.
 * @param game The current game data object.
 */
async function advanceToNextRound(transaction: adminTypes.firestore.Transaction, gameRef: adminTypes.firestore.DocumentReference, game: Game): Promise<void> {
    const { players, settings, deck = [], currentRound = 1, roundPoints = {} } = game;
    const storyteller = players.find(p => p.isStoryteller);
    if (!storyteller) throw new Error("Storyteller not found for scoring.");
    
    let playersWithUpdatedScores = players.map(p => ({
        ...p,
        score: p.score + (roundPoints[p.id] || 0)
    }));

    // Increment storyteller count for the player who was just storyteller
    playersWithUpdatedScores = playersWithUpdatedScores.map(p => {
        if (p.id === storyteller.id) {
            return { ...p, storytellerCount: (p.storytellerCount || 0) + 1 };
        }
        return p;
    });
    
    // --- Now check end conditions with the final state of this round ---
    const winnerByScore = settings?.useMaxScore && playersWithUpdatedScores.some(p => p.score >= (settings.maxScore ?? 30));
    const roundLimitReached = settings?.useMaxRounds && currentRound >= (settings.maxRounds ?? 10);
    const storytellerTurnLimitReached = settings?.useRoundsAsStoryteller && playersWithUpdatedScores.every(p => (p.storytellerCount || 0) >= (settings.roundsAsStoryteller ?? 2));
    const isDeckEmpty = !settings?.noNewCardsMode && deck.length < players.length;
    const playersOutOfCards = settings?.noNewCardsMode && playersWithUpdatedScores.some(p => p.hand?.length === 0);

    if (winnerByScore || roundLimitReached || storytellerTurnLimitReached || isDeckEmpty || playersOutOfCards) {
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 1);
        transaction.update(gameRef, {
            players: playersWithUpdatedScores,
            status: 'finished',
            expireAt: admin.firestore.Timestamp.fromDate(expirationDate),
        });
        return;
    }
    
    // --- Not finished, so prepare for next round ---
    const mutableDeck = [...deck];
    const playersWithNewCards = playersWithUpdatedScores.map(player => {
        if (game.settings?.noNewCardsMode) {
            return player;
        }

        const newCardId = mutableDeck.shift();
        const newCard = newCardId ? fullDeck.find(c => c.id === newCardId) : null;
        const hand = [...(player.hand || [])];
        if (newCard) {
            hand.push(newCard);
        }
        return { ...player, hand };
    });

    const currentStorytellerIndex = players.findIndex(p => p.isStoryteller);
    const nextStorytellerIndex = (currentStorytellerIndex + 1) % players.length;
    const playersForNextRound = playersWithNewCards.map((p, index) => ({
        ...p,
        isStoryteller: index === nextStorytellerIndex
    }));

    transaction.update(gameRef, {
        players: playersForNextRound,
        deck: mutableDeck,
        prompt: '',
        submittedCards: [],
        votes: [],
        roundState: 'STORYTELLER_PROMPT',
        readyForNextRound: [],
        currentRound: currentRound + 1,
        roundPoints: {},
    });
}

/**
 * Marks a player as ready for the next round. If all players are ready,
 * it triggers the logic to advance the game.
 * @param {string} gameId - The ID of the game.
 * @param {string} userId - The ID of the player who is ready.
 */
export async function playerReadyForNextRound(gameId: string, userId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");

            const game = gameSnap.data() as Game;

            // Guard clause: Only actual players can signal readiness.
            const isPlayerInGame = game.players.some(p => p.id === userId);
            if (!isPlayerInGame) {
                // Silently ignore if a spectator or non-existent user calls this.
                return;
            }

            if (game.roundState !== 'REVEAL') return;
            if (game.readyForNextRound?.includes(userId)) return;

            const updatedReadyList = [...(game.readyForNextRound || []), userId];

            if (updatedReadyList.length >= game.players.length) {
                await advanceToNextRound(transaction, gameRef, game);
            } else {
                transaction.update(gameRef, { readyForNextRound: updatedReadyList });
            }
        });
    } catch (error) {
        console.error("Error starting next round:", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not start the next round.");
    }
}

/**
 * Updates a player's name in the game.
 * @param {string} gameId - The ID of the game.
 * @param {string} playerId - The ID of the player updating their name.
 * @param {string} newName - The new name for the player.
 */
export async function updatePlayerName(gameId: string, playerId: string, newName: string): Promise<void> {
    const trimmedName = newName.trim();
    if (!trimmedName || trimmedName.length < 3 || trimmedName.length > 12) {
        throw new Error("Invalid name. Must be between 3 and 12 characters.");
    }

    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) {
                throw new Error("Game not found.");
            }

            const gameData = gameSnap.data() as Game;
            let playerFound = false;

            const updatedPlayers = gameData.players.map(p => {
                if (p.id === playerId) {
                    playerFound = true;
                    return { ...p, name: trimmedName };
                }
                return p;
            });
            
            const updatedSpectators = gameData.spectators?.map(s => {
                 if (s.id === playerId) {
                    playerFound = true;
                    return { ...s, name: trimmedName };
                }
                return s;
            }) ?? [];

            if (!playerFound) {
                throw new Error("Player not found in this game.");
            }
            
            const updates: { players: Player[]; spectators?: Player[] } = {
                players: updatedPlayers
            };
            if(gameData.spectators) {
                updates.spectators = updatedSpectators;
            }

            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error updating player name:", error);
        throw error instanceof Error ? error : new Error("Could not update player name.");
    }
}

/**
 * Adds a bot player to the game. For testing purposes.
 * @param {string} gameId - The ID of the game.
 */
export async function addBotToGame(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) {
                throw new Error("Game not found.");
            }

            const gameData = gameSnap.data() as Game;
            if (gameData.players.length >= 12) { // Max 12 players
                throw new Error("Lobby is full.");
            }
            
            const botCount = gameData.players.filter(p => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            const botName = `Bot ${botCount + 1}`;

            const usedColors = gameData.players.map(p => p.avatarColor);
            const availableColor = AVATAR_COLORS.find(c => !usedColors.includes(c)) || AVATAR_COLORS[gameData.players.length % AVATAR_COLORS.length];

            const newBot: Player = {
                id: botId,
                name: botName,
                score: 0,
                avatarColor: availableColor,
                storytellerCount: 0,
            };
            
            transaction.update(gameRef, {
                players: admin.firestore.FieldValue.arrayUnion(newBot)
            });
        });
    } catch (error) {
        console.error("Error adding bot:", error);
        throw error instanceof Error ? error : new Error("Could not add bot to game.");
    }
}

/**
 * Makes one available bot submit a card. For testing purposes.
 * @param {string} gameId - The ID of the game.
 */
export async function botSubmitCard(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");
            
            const gameData = gameSnap.data() as Game;
            if (gameData.roundState !== 'PLAYER_SUBMISSIONS') {
                throw new Error("It's not the player submission phase.");
            }

            const submittedPlayerIds = gameData.submittedCards?.map(sc => sc.playerId) || [];
            const botToAct = gameData.players.find(p => p.id.startsWith('bot_') && !submittedPlayerIds.includes(p.id));

            if (!botToAct || !botToAct.hand || botToAct.hand.length === 0) {
                throw new Error("No available bot with cards to submit.");
            }
            
            const cardToSubmit = botToAct.hand[0]; // Bot just submits its first card
            
            const { players, submittedCards = [] } = gameData;
            
            const updatedPlayers = players.map(p => {
                if (p.id === botToAct.id) {
                    const newHand = p.hand?.filter(c => c.id !== cardToSubmit.id) || [];
                    return { ...p, hand: newHand };
                }
                return p;
            });

            const submittedBotCard: SubmittedCard = { playerId: botToAct.id, card: cardToSubmit };
            const updatedSubmittedCards = [...submittedCards, submittedBotCard];
            const updates: { [key: string]: any } = {
                submittedCards: updatedSubmittedCards,
                players: updatedPlayers,
            };

            if (updatedSubmittedCards.length === gameData.players.length) {
                updates.roundState = 'VOTING';
            }
            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error with bot card submission wrapper:", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not make bot submit card.");
    }
}


/**
 * Makes one available bot vote for a card. For testing purposes.
 * @param {string} gameId - The ID of the game.
 */
export async function botVote(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");
            
            const gameData = gameSnap.data() as Game;
            if (gameData.roundState !== 'VOTING') {
                throw new Error("It's not the voting phase.");
            }
            if (!gameData.submittedCards || gameData.submittedCards.length < gameData.players.length) {
                throw new Error("Not all cards have been submitted yet.");
            }

            const voterIds = gameData.votes?.map(v => v.voterId) || [];
            const botToAct = gameData.players.find(p => p.id.startsWith('bot_') && !voterIds.includes(p.id) && !p.isStoryteller);

            if (!botToAct) {
                throw new Error("No available bot to vote.");
            }

            // Find a card to vote for that is not the bot's own card.
            const votableCards = gameData.submittedCards.filter(sc => sc.playerId !== botToAct.id);

            if (votableCards.length === 0) {
                 throw new Error("No valid card for the bot to vote for.");
            }

            const cardToVoteFor = votableCards[Math.floor(Math.random() * votableCards.length)];

            const newVote: Vote = { voterId: botToAct.id, votedCardPlayerId: cardToVoteFor.playerId };
            const updatedVotes = [...(gameData.votes || []), newVote];
            
            const updates: { [key:string]: any } = {
                votes: updatedVotes
            };

            const nonStorytellers = gameData.players.filter(p => !p.isStoryteller);
            if (updatedVotes.length === nonStorytellers.length) {
                updates.roundState = 'REVEAL';
                const gameForScoring = { ...gameData, votes: updatedVotes };
                updates.roundPoints = calculateRoundPoints(gameForScoring);
            }

            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error with bot voting:", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not make bot vote.");
    }
}

/**
 * Makes one available bot signal they are ready for the next round. For testing purposes.
 * @param {string} gameId - The ID of the game.
 */
export async function botReadyForNextRound(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");

            const game = gameSnap.data() as Game;
            if (game.roundState !== 'REVEAL') throw new Error("It's not the round reveal phase.");

            const readyPlayerIds = game.readyForNextRound || [];
            const botToAct = game.players.find(p => p.id.startsWith('bot_') && !readyPlayerIds.includes(p.id));

            if (!botToAct) {
                throw new Error("No available bot to signal readiness.");
            }
            
            // Re-implement playerReadyForNextRound logic to work within this transaction
            const updatedReadyList = [...readyPlayerIds, botToAct.id];
            
            if (updatedReadyList.length < game.players.length) {
                 transaction.update(gameRef, { readyForNextRound: updatedReadyList });
            } else {
                // All players ready, process next round
                await advanceToNextRound(transaction, gameRef, game);
            }
        });
    } catch (error) {
        console.error("Error with bot readying up:", error);
        if (error instanceof Error) throw error;
        throw new Error("Could not make bot ready up.");
    }
}
