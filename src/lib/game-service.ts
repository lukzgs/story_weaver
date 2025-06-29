'use server';
import { firestore } from './firebase';
import { collection, doc, setDoc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import type { Player, Game } from './types';

function generateGameCode() {
    return Math.random().toString(36).substring(2, 7).toUpperCase();
}

export async function createGame(host: Player): Promise<string> {
    const gameCode = generateGameCode();
    const gameId = gameCode; 

    const newGame: Game = {
        id: gameId,
        hostId: host.id,
        players: [host],
        status: 'lobby',
        gameCode: gameCode,
    };

    try {
        await setDoc(doc(firestore, 'games', gameId), newGame);
        return gameId;
    } catch (error) {
        console.error("Error creating game:", error);
        throw new Error("Could not create game.");
    }
}

export async function joinGame(gameId: string, player: Player): Promise<void> {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        const gameSnap = await getDoc(gameRef);
        if (!gameSnap.exists()) {
            throw new Error("Game not found.");
        }
        
        const gameData = gameSnap.data() as Game;
        const playerExists = gameData.players.some(p => p.id === player.id);

        if (!playerExists) {
            await updateDoc(gameRef, {
                players: arrayUnion(player)
            });
        }
    } catch (error) {
        console.error("Error joining game:", error);
        throw error;
    }
}

export async function getGame(gameId: string): Promise<Game | null> {
    const gameRef = doc(firestore, 'games', gameId);
    const gameSnap = await getDoc(gameRef);

    if (gameSnap.exists()) {
        return gameSnap.data() as Game;
    } else {
        return null;
    }
}

export async function startGame(gameId: string) {
    const gameRef = doc(firestore, 'games', gameId);
    try {
        await updateDoc(gameRef, {
            status: 'playing'
        });
    } catch(error) {
        console.error("Error starting game: ", error);
        throw new Error("Could not start game.");
    }
}
