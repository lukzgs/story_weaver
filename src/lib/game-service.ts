
'use server';
import { firestore } from './firebase';
import { collection, doc, setDoc, getDoc, updateDoc, arrayUnion, runTransaction } from 'firebase/firestore';
import type { Player, Game, GameSettings, Card, SubmittedCard } from './types';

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
        const gameRef = doc(firestore, 'games', gameCode);
        const gameSnap = await getDoc(gameRef);
        codeExists = gameSnap.exists();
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
        avatar: host.avatar,
    };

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
        },
    };

    try {
        await setDoc(doc(firestore, 'games', gameId), newGame);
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
    const gameRef = doc(firestore, 'games', gameId);
    try {
        await runTransaction(firestore, async (transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists()) {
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

            if (gameData.status === 'lobby') {
                transaction.update(gameRef, { players: arrayUnion(player) });
            } else if (gameData.status === 'playing') {
                transaction.update(gameRef, { spectators: arrayUnion(player) });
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
    const gameRef = doc(firestore, 'games', gameId.toLowerCase());
    const gameSnap = await getDoc(gameRef);

    if (gameSnap.exists()) {
        return gameSnap.data() as Game;
    } else {
        return null;
    }
}

/**
 * Starts the game by changing its status to 'playing' and assigning a storyteller.
 * @param {string} gameId - The ID of the game to start.
 */
export async function startGame(gameId: string): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        await runTransaction(firestore, async (transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists()) {
                throw new Error("Game not found.");
            }

            const gameData = gameSnap.data() as Game;

            // Randomly select the first storyteller
            const storytellerIndex = Math.floor(Math.random() * gameData.players.length);
            const updatedPlayers = gameData.players.map((p, index) => ({
                ...p,
                isStoryteller: index === storytellerIndex
            }));

            transaction.update(gameRef, {
                status: 'playing',
                players: updatedPlayers,
                prompt: '',
                submittedCards: []
            });
        });
    } catch (error) {
        console.error("Error starting game: ", error);
        throw new Error("Could not start game.");
    }
}

/**
 * Updates the game settings.
 * @param {string} gameId - The ID of the game to update.
 * @param {Partial<GameSettings>} settings - The settings to update.
 */
export async function updateGameSettings(gameId: string, settings: Partial<GameSettings>): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    const updateData: { [key: string]: any } = {};

    if (settings.maxScore !== undefined) {
        updateData['settings.maxScore'] = settings.maxScore;
    }
    if (settings.maxRounds !== undefined) {
        updateData['settings.maxRounds'] = settings.maxRounds;
    }

    try {
        await updateDoc(gameRef, updateData);
    } catch (error) {
        console.error("Error updating game settings:", error);
        throw new Error("Could not update game settings.");
    }
}

/**
 * Updates the game with the storyteller's prompt and their chosen card.
 * @param {string} gameId - The ID of the game to update.
 * @param {string} storytellerId - The ID of the storyteller.
 * @param {string} prompt - The prompt for the current round.
 * @param {Card} card - The card chosen by the storyteller.
 */
export async function submitPrompt(gameId: string, storytellerId: string, prompt: string, card: Card): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        const submittedCard: SubmittedCard = { playerId: storytellerId, card };
        await updateDoc(gameRef, {
            prompt: prompt,
            submittedCards: arrayUnion(submittedCard)
        });
    } catch (error) {
        console.error("Error submitting prompt:", error);
        throw new Error("Could not submit prompt.");
    }
}

/**
 * Submits a card from a non-storyteller player.
 * @param {string} gameId - The ID of the game.
 * @param {string} playerId - The ID of the player.
 * @param {Card} card - The card being submitted.
 */
export async function submitPlayerCard(gameId: string, playerId: string, card: Card): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        const submittedCard: SubmittedCard = { playerId: playerId, card };
        await updateDoc(gameRef, {
            submittedCards: arrayUnion(submittedCard)
        });
    } catch (error) {
        console.error("Error submitting player card:", error);
        throw new Error("Could not submit card.");
    }
}

/**
 * Removes a player or spectator from a game. If the host leaves, assigns a new host.
 * @param {string} gameId - The ID of the game to leave.
 * @param {string} userId - The ID of the user leaving.
 * @returns {Promise<void>}
 */
export async function leaveGame(gameId: string, userId: string): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        await runTransaction(firestore, async (transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists()) {
                return; // Game doesn't exist, nothing to do.
            }

            const gameData = gameSnap.data() as Game;
            
            const wasPlayer = gameData.players.some(p => p.id === userId);
            const updatedPlayers = gameData.players.filter(p => p.id !== userId);
            const updatedSpectators = gameData.spectators?.filter(s => s.id !== userId) ?? [];

            const wasSpectator = (gameData.spectators?.length ?? 0) > updatedSpectators.length;

            if (!wasPlayer && !wasSpectator) {
                return; // User was not in the game.
            }

            const updates: { [key: string]: any } = {
                players: updatedPlayers,
                spectators: updatedSpectators,
            };

            // If the host left and there are still players...
            if (wasPlayer && userId === gameData.hostId && updatedPlayers.length > 0) {
                // ...assign the first player in the list as the new host.
                updates.hostId = updatedPlayers[0].id;
            }
            
            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error leaving game:", error);
        throw new Error("Could not leave the game.");
    }
}

/**
 * Adds a bot player to the game. For testing purposes.
 * @param {string} gameId - The ID of the game.
 */
export async function addBotToGame(gameId: string): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        await runTransaction(firestore, async (transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists()) {
                throw new Error("Game not found.");
            }

            const gameData = gameSnap.data() as Game;
            if (gameData.players.length >= 12) { // Max 12 players
                throw new Error("Lobby is full.");
            }
            
            const botCount = gameData.players.filter(p => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            const botName = `Bot ${botCount + 1}`;

            const newBot: Player = {
                id: botId,
                name: botName,
                score: 0,
                avatar: `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${botId}`
            };
            
            transaction.update(gameRef, {
                players: arrayUnion(newBot)
            });
        });
    } catch (error) {
        console.error("Error adding bot:", error);
        throw error instanceof Error ? error : new Error("Could not add bot to game.");
    }
}
