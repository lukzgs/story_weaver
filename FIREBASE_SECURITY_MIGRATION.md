# Firebase Admin SDK Production Setup

This document describes the production-ready Firebase Admin SDK configuration for the Story Weaver application.

## Overview

The application now uses Firebase Admin SDK exclusively for all server-side operations. All mock implementations have been removed to ensure production readiness.

## Architecture

### Server Actions
- **Direct Import**: Game pages import server actions directly from `src/lib/game-service.ts`
- **No API Endpoints**: No intermediate API layer for game operations
- **Real-time Updates**: Simple polling every 2 seconds for game state updates

### Firebase Admin SDK
- **Production Ready**: No mock implementations or fallbacks
- **Environment Variables**: Requires proper Firebase credentials
- **Error Handling**: Fails fast if environment variables are missing

## Required Environment Variables

Create a `.env.local` file in the root directory:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

See `FIREBASE_SETUP.md` for detailed setup instructions.

## Code Structure

### Firebase Admin Configuration
```typescript
// src/lib/firebase-admin.ts
import * as admin from 'firebase-admin';

// Requires environment variables - no fallbacks
if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  throw new Error('Missing required Firebase Admin SDK environment variables');
}

// Initialize with proper credentials
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: FIREBASE_PROJECT_ID,
    clientEmail: FIREBASE_CLIENT_EMAIL,
    privateKey: privateKey,
  }),
});
```

### Game Service
```typescript
// src/lib/game-service.ts
'use server';
import { db, admin } from './firebase-admin';
import type * as adminTypes from 'firebase-admin';

// All functions use real Firebase Admin SDK
export async function createGame(host: Player): Promise<string> {
  // Real Firestore operations
  await db.collection('games').doc(gameId).set(newGame);
  return gameId;
}
```

### Game Pages
```typescript
// src/app/game/[gameId]/page.tsx
import { getGame, submitPlayerCard } from '@/lib/game-service';

// Direct server action calls with polling
useEffect(() => {
  const interval = setInterval(async () => {
    const gameData = await getGame(gameId);
    setGame(gameData);
  }, 2000);
  
  return () => clearInterval(interval);
}, [gameId]);
```

## Type Safety

### Admin Types
```typescript
import type * as adminTypes from 'firebase-admin';

// Use adminTypes for type annotations
await db.runTransaction(async (transaction: adminTypes.firestore.Transaction) => {
  // Transaction operations
});

// Use admin instance for values
const timestamp = admin.firestore.Timestamp.fromDate(new Date());
```

## Security

### Server-Side Only
- All Firebase Admin SDK operations are server-side
- No client-side admin credentials
- Proper Firestore security rules still apply

### Authentication
- Client-side Firebase Auth for user authentication
- Server-side admin operations with full privileges
- User identity verified through Firebase Auth tokens

## Performance Considerations

### Polling Strategy
- Current: 2-second intervals
- Future optimization: WebSocket connections or Firebase real-time listeners
- Efficient for small-scale applications

### Database Operations
- Transactions for consistency
- Optimistic updates where possible
- Proper error handling and rollback

## Deployment

### Environment Variables
Ensure all required environment variables are set in your deployment environment:
- Vercel: Project Settings > Environment Variables
- Netlify: Site Settings > Environment Variables
- Other platforms: Follow their environment variable setup

### Build Process
```bash
# Test locally
npm run typecheck
npm run build

# Deploy
# Environment variables must be set in deployment platform
```

## Troubleshooting

### Missing Environment Variables
```
Error: Missing required Firebase Admin SDK environment variables
```
Solution: Set up `.env.local` file with proper Firebase credentials

### Invalid Private Key
```
Error: Invalid PEM formatted message
```
Solution: Ensure private key is properly formatted with escaped newlines

### Permission Errors
```
Error: Missing or insufficient permissions
```
Solution: Check Firebase project permissions and service account roles

## Migration Benefits

1. **Production Ready**: No mock implementations that could cause issues
2. **Type Safety**: Proper TypeScript types for all Firebase operations
3. **Simplified Architecture**: Direct server action imports
4. **Better Error Handling**: Fail fast with clear error messages
5. **Performance**: Reduced complexity and overhead 
