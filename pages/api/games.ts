import type { NextApiRequest, NextApiResponse } from 'next';
import { db, admin } from '../../src/lib/firebase-admin';
import type * as adminTypes from 'firebase-admin';
import type { Player, Game, GameSettings } from '../../src/lib/types';

// Helper function to verify and get user from ID token
async function verifyAuth(req: NextApiRequest) {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : null;
  
  if (!idToken) {
    throw new Error('No authentication token provided');
  }
  
  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    return decodedToken;
  } catch (error) {
    throw new Error('Invalid authentication token');
  }
}

// Generate unique game code
async function generateUniqueGameCode(): Promise<string> {
  let gameCode = '';
  let codeExists = true;
  while (codeExists) {
    gameCode = Math.random().toString(36).substring(2, 6).toLowerCase();
    const gameDoc = await db.collection('games').doc(gameCode).get();
    codeExists = gameDoc.exists;
  }
  return gameCode;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Verify authentication
    const user = await verifyAuth(req);
    
    // No need for custom tokens - Admin SDK has full privileges
    switch (req.method) {
      case 'POST':
        return await handleCreateGame(req, res, user);
      case 'GET':
        return await handleGetGame(req, res, user);
      case 'PUT':
        return await handleUpdateGame(req, res, user);
      case 'PATCH':
        return await handleJoinGame(req, res, user);
      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error: any) {
    console.error('Games API error:', error);
    return res.status(401).json({ error: error.message || 'Authentication failed' });
  }
}

async function handleCreateGame(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const { player } = req.body;
    
    if (!player || !player.name || player.name.trim().length < 3) {
      return res.status(400).json({ error: 'Invalid player data' });
    }
    
    const gameId = await generateUniqueGameCode();
    const AVATAR_COLORS = [
      'bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5', 'bg-chart-6',
      'bg-chart-7', 'bg-chart-8', 'bg-chart-9', 'bg-chart-10', 'bg-chart-11', 'bg-chart-12'
    ];
    
    const hostPlayer: Player = {
      id: user.uid,
      name: player.name,
      score: 0,
      avatarColor: AVATAR_COLORS[0],
      storytellerCount: 0,
    };
    
    const expirationDate = new Date();
    expirationDate.setHours(expirationDate.getHours() + 48);
    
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
      },
      deck: [],
      expireAt: admin.firestore.Timestamp.fromDate(expirationDate),
    };
    
    await db.collection('games').doc(gameId).set(newGame);
    
    return res.status(200).json({ gameId, success: true });
  } catch (error: any) {
    console.error('Create game error:', error);
    return res.status(500).json({ error: 'Failed to create game' });
  }
}

async function handleGetGame(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const { gameId } = req.query;
    
    if (!gameId || typeof gameId !== 'string') {
      return res.status(400).json({ error: 'Game ID is required' });
    }
    
    const gameDoc = await db.collection('games').doc(gameId.toLowerCase()).get();
    
    if (!gameDoc.exists) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    const gameData = gameDoc.data() as Game;
    
    // Convert Firestore timestamp to ISO string for serialization
    if (gameData.expireAt && typeof gameData.expireAt.toDate === 'function') {
      gameData.expireAt = gameData.expireAt.toDate().toISOString();
    }
    
    return res.status(200).json({ game: gameData });
  } catch (error: any) {
    console.error('Get game error:', error);
    return res.status(500).json({ error: 'Failed to get game' });
  }
}

async function handleUpdateGame(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const { gameId } = req.query;
    const { settings } = req.body;
    
    if (!gameId || typeof gameId !== 'string') {
      return res.status(400).json({ error: 'Game ID is required' });
    }
    
    if (!settings) {
      return res.status(400).json({ error: 'Settings are required' });
    }
    
    const gameRef = db.collection('games').doc(gameId);
    const gameDoc = await gameRef.get();
    
    if (!gameDoc.exists) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    const gameData = gameDoc.data() as Game;
    
    // Check if user is the host
    if (gameData.hostId !== user.uid) {
      return res.status(403).json({ error: 'Only the host can update game settings' });
    }
    
    const updateData: { [key: string]: any } = {};
    Object.keys(settings).forEach(key => {
      const typedKey = key as keyof GameSettings;
      if (settings[typedKey] !== undefined) {
        updateData[`settings.${typedKey}`] = settings[typedKey];
      }
    });
    
    if (Object.keys(updateData).length > 0) {
      await gameRef.update(updateData);
    }
    
    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Update game error:', error);
    return res.status(500).json({ error: 'Failed to update game' });
  }
}

async function handleJoinGame(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const { gameId } = req.query;
    const { player } = req.body;
    
    if (!gameId || typeof gameId !== 'string') {
      return res.status(400).json({ error: 'Game ID is required' });
    }
    
    if (!player || !player.name || player.name.trim().length < 3) {
      return res.status(400).json({ error: 'Invalid player data' });
    }
    
    const gameRef = db.collection('games').doc(gameId.toLowerCase());
    
    await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
      const gameDoc = await transaction.get(gameRef);
      
      if (!gameDoc.exists) {
        throw new Error('Game not found');
      }
      
      const gameData = gameDoc.data() as Game;
      
      // Check if game is full (assuming max 8 players)
      if (gameData.players.length >= 8) {
        throw new Error('Game is full');
      }
      
      // Check if user is already in the game
      const existingPlayer = gameData.players.find(p => p.id === user.uid);
      if (existingPlayer) {
        throw new Error('User is already in this game');
      }
      
      const AVATAR_COLORS = [
        'bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5', 'bg-chart-6',
        'bg-chart-7', 'bg-chart-8', 'bg-chart-9', 'bg-chart-10', 'bg-chart-11', 'bg-chart-12'
      ];
      
      const newPlayer: Player = {
        id: user.uid,
        name: player.name,
        score: 0,
        avatarColor: AVATAR_COLORS[gameData.players.length % AVATAR_COLORS.length],
        storytellerCount: 0,
      };
      
      transaction.update(gameRef, {
        players: admin.firestore.FieldValue.arrayUnion(newPlayer)
      });
    });
    
    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Join game error:', error);
    return res.status(500).json({ error: error.message || 'Failed to join game' });
  }
} 