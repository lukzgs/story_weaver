// This file has been removed to improve security and performance.
// All game logic is now handled by server actions in src/lib/game-service.ts.
import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
    res.status(410).json({ error: 'This API endpoint has been removed.' });
}
