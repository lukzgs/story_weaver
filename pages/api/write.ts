// pages/api/write.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import admin from 'firebase-admin';

if (!admin.apps.length) {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (!FIREBASE_PRIVATE_KEY) {
    throw new Error('Missing FIREBASE_PRIVATE_KEY');
  }
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId:   FIREBASE_PROJECT_ID!,
      clientEmail: FIREBASE_CLIENT_EMAIL!,
      // Replace literal "\n" from your env with actual newlines
      privateKey:  FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
  });
}

const db = admin.firestore();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  // 1) Grab the bearer token:
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ')
    ? authHeader.split('Bearer ')[1]
    : null;
  if (!idToken) {
    return res.status(401).json({ error: 'No ID token provided' });
  }

  try {
    // 2) Verify it and ensure internal:true
    const decoded = await admin.auth().verifyIdToken(idToken);
    if (!decoded.internal) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // 3) Now safe to write:
    const docRef = db.collection('games').doc();
    await docRef.set({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return res.status(200).json({ success: true, id: docRef.id });

  } catch (e: any) {
    console.error('Auth/Write error:', e);
    return res.status(500).json({ error: e.message || 'Write failed' });
  }
}
