
'use server';
import { db, admin } from './firebase-admin';
import type * as adminTypes from 'firebase-admin';
import type { Player, Game } from './types';
import { shuffleArray } from './utils';

const BOT_NAMES = [
  'Orion', 'Lyra', 'Cygnus', 'Aquila', 'Pegasus', 'Andromeda', 
  'Cassiopeia', 'Ursa', 'Leo', 'Virgo', 'Scorpius', 'Draco'
];
const AVATAR_COLORS = [
    'bg-red-400', 'bg-blue-400', 'bg-green-400', 'bg-yellow-400', 'bg-indigo-400', 'bg-pink-400', 
    'bg-purple-400', 'bg-teal-400', 'bg-orange-400', 'bg-cyan-400', 'bg-lime-400', 'bg-rose-400'
];

/**
 * Adds a bot player to a game lobby.
 * @param {string} gameId - The ID of the game.
 */
export async function addBot(gameId: string): Promise<void> {
  const gameRef = db.collection('games').doc(gameId);

  try {
    await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
      const gameSnap = await transaction.get(gameRef);
      if (!gameSnap.exists) {
        throw new Error("Game not found.");
      }

      const gameData = gameSnap.data() as Game;
      if (gameData.players.length >= 12) {
        throw new Error("Game is full.");
      }

      const existingNames = gameData.players.map(p => p.name);
      let botName = '';
      const availableNames = shuffleArray(BOT_NAMES.filter(n => !existingNames.includes(n)));
      if (availableNames.length > 0) {
        botName = availableNames[0];
      } else {
        // Fallback if all names are taken
        botName = `Bot${gameData.players.length + 1}`;
      }
      
      const usedColors = gameData.players.map(p => p.avatarColor);
      const availableColor = AVATAR_COLORS.find(c => !usedColors.includes(c)) || AVATAR_COLORS[gameData.players.length % AVATAR_COLORS.length];

      const botId = `bot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const newBot: Player = {
        id: botId,
        name: botName,
        score: 0,
        isBot: true,
        avatarColor: availableColor,
        storytellerCount: 0,
      };

      transaction.update(gameRef, {
        players: admin.firestore.FieldValue.arrayUnion(newBot)
      });
    });
  } catch (error) {
    console.error("Error adding bot:", error);
    throw error;
  }
}

/**
 * Makes a bot perform a card submission action.
 * If a bot is the storyteller, it submits a prompt and card.
 * Otherwise, it makes a non-storyteller bot submit a card.
 * @param {string} gameId - The ID of the game.
 */
export async function botSubmitCard(gameId: string): Promise<void> {
  const gameRef = db.collection('games').doc(gameId);

  try {
    await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
      const gameSnap = await transaction.get(gameRef);
      if (!gameSnap.exists) throw new Error("Game not found.");
      
      const game = gameSnap.data() as Game;
      const storyteller = game.players.find(p => p.isStoryteller);

      // Scenario 1: It's the storyteller's turn to submit a prompt
      if (game.roundState === 'STORYTELLER_PROMPT') {
        if (!storyteller || !storyteller.isBot) {
          // A human is storyteller, do nothing.
          return;
        }

        const botStoryteller = storyteller;
        if (!botStoryteller.hand || botStoryteller.hand.length === 0) return;

        const cardToSubmit = botStoryteller.hand[0];
        const prompt = "A bot's dream...";
        
        const newHand = botStoryteller.hand.filter(c => c.id !== cardToSubmit.id);
        const updatedPlayers = game.players.map(p => p.id === botStoryteller.id ? { ...p, hand: newHand } : p);

        transaction.update(gameRef, {
            prompt: prompt,
            submittedCards: admin.firestore.FieldValue.arrayUnion({ playerId: botStoryteller.id, card: cardToSubmit }),
            roundState: 'PLAYER_SUBMISSIONS',
            players: updatedPlayers,
        });
        return;
      }

      // Scenario 2: It's the players' turn to submit cards
      if (game.roundState === 'PLAYER_SUBMISSIONS') {
        const bots = game.players.filter(p => p.isBot);

        // Find a bot that hasn't submitted yet and is not the storyteller
        const botToPlay = bots.find(bot => {
          const hasSubmitted = game.submittedCards?.some(sc => sc.playerId === bot.id);
          return !hasSubmitted && !bot.isStoryteller;
        });
        
        if (!botToPlay || !botToPlay.hand || botToPlay.hand.length === 0) {
          return;
        }

        const cardToSubmit = botToPlay.hand[0];
        const newHand = botToPlay.hand.filter(c => c.id !== cardToSubmit.id);
        const updatedPlayers = game.players.map(p => p.id === botToPlay.id ? { ...p, hand: newHand } : p);
        const submittedCard = { playerId: botToPlay.id, card: cardToSubmit };
        const updatedSubmittedCards = [...(game.submittedCards || []), submittedCard];
        
        const updates: { [key: string]: any } = {
            submittedCards: updatedSubmittedCards,
            players: updatedPlayers,
        };

        if (updatedSubmittedCards.length === game.players.length) {
            updates.roundState = 'VOTING';
        }
        
        transaction.update(gameRef, updates);
      }
    });
  } catch (error) {
    console.error("Error making bot submit card:", error);
    throw error;
  }
}

/**
 * Makes the oldest bot that hasn't voted yet cast a vote.
 * @param {string} gameId - The ID of the game.
 */
export async function botVote(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");
            
            const game = gameSnap.data() as Game;
            if (game.roundState !== 'VOTING') return;

            const nonStorytellerBots = game.players.filter(p => p.isBot && !p.isStoryteller);
            
            const botToVote = nonStorytellerBots.find(bot => {
                return !game.votes?.some(v => v.voterId === bot.id);
            });

            if (!botToVote) return; // No bot available to vote

            const storyteller = game.players.find(p => p.isStoryteller);
            const submittableCards = game.submittedCards?.filter(sc => sc.playerId !== botToVote.id && sc.playerId !== storyteller?.id) ?? [];
            
            if (submittableCards.length === 0) {
                 // Bot can only vote for storyteller card if no other options
                const storytellerCard = game.submittedCards?.find(sc => sc.playerId === storyteller?.id);
                if (storytellerCard) {
                    submittableCards.push(storytellerCard);
                } else {
                    return; // No cards to vote for
                }
            }

            const votedCard = shuffleArray(submittableCards)[0];

            const newVote = { voterId: botToVote.id, votedCardPlayerId: votedCard.playerId };
            const updatedVotes = [...(game.votes || []), newVote];

            const updates: { [key: string]: any } = {
                votes: updatedVotes
            };

            const nonStorytellers = game.players.filter(p => !p.isStoryteller);
            if (updatedVotes.length >= nonStorytellers.length) {
                updates.roundState = 'REVEAL';
                // Lazy import to avoid circular dependency
                const { calculateRoundPoints } = await import('./game-service');
                updates.roundPoints = await calculateRoundPoints({ ...game, votes: updatedVotes });
            }

            transaction.update(gameRef, updates);
        });
    } catch (error) {
        console.error("Error making bot vote:", error);
        throw error;
    }
}

/**
 * Makes the oldest bot that isn't ready for the next round mark itself as ready.
 * @param {string} gameId - The ID of the game.
 */
export async function botReadyUp(gameId: string): Promise<void> {
    const gameRef = db.collection('games').doc(gameId);
    try {
        await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
            const gameSnap = await transaction.get(gameRef);
            if (!gameSnap.exists) throw new Error("Game not found.");

            const game = gameSnap.data() as Game;
            if (game.roundState !== 'REVEAL') return;

            const botToReady = game.players.find(p => p.isBot && !game.readyForNextRound?.includes(p.id));

            if (!botToReady) return;

            const updatedReadyList = [...(game.readyForNextRound || []), botToReady.id];

            if (updatedReadyList.length >= game.players.length) {
                 // Lazy import to avoid circular dependency
                const { advanceToNextRound } = await import('./game-service');
                await advanceToNextRound(transaction, gameRef, game);
            } else {
                transaction.update(gameRef, { readyForNextRound: updatedReadyList });
            }
        });
    } catch (error) {
        console.error("Error readying up bot:", error);
        throw error;
    }
}
