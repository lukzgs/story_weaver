
import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
let db: admin.firestore.Firestore;
let adminInstance: typeof admin;

try {
  if (!admin.apps.length) {
    const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
    
    // Debug logging for environment variables
    console.log('Firebase Admin SDK initialization...');
    console.log('FIREBASE_PROJECT_ID:', FIREBASE_PROJECT_ID ? 'SET' : 'NOT SET');
    console.log('FIREBASE_CLIENT_EMAIL:', FIREBASE_CLIENT_EMAIL ? 'SET' : 'NOT SET');
    console.log('FIREBASE_PRIVATE_KEY:', FIREBASE_PRIVATE_KEY ? 'SET' : 'NOT SET');
    
    if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
      console.error('Missing Firebase Admin SDK environment variables:');
      console.error('- FIREBASE_PROJECT_ID:', FIREBASE_PROJECT_ID ? '✓' : '✗');
      console.error('- FIREBASE_CLIENT_EMAIL:', FIREBASE_CLIENT_EMAIL ? '✓' : '✗');
      console.error('- FIREBASE_PRIVATE_KEY:', FIREBASE_PRIVATE_KEY ? '✓' : '✗');
      console.error('');
      console.error('Please set these environment variables:');
      console.error('1. Go to your Firebase project settings');
      console.error('2. Navigate to Service Accounts');
      console.error('3. Generate a new private key');
      console.error('4. Set the environment variables in your .env.local file');
      
      throw new Error('Missing required Firebase Admin SDK environment variables');
    }
    
    // Properly format the private key - handle both escaped and unescaped newlines
    let privateKey = FIREBASE_PRIVATE_KEY;
    if (privateKey.includes('\\n')) {
      privateKey = privateKey.replace(/\\n/g, '\n');
    }
    
    // Validate private key format
    if (!privateKey.includes('-----BEGIN PRIVATE KEY-----') || !privateKey.includes('-----END PRIVATE KEY-----')) {
      console.error('Invalid private key format. Expected PEM format with BEGIN/END markers.');
      throw new Error('Invalid private key format');
    }
    
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey,
      }),
    });
    
    console.log('Firebase Admin SDK initialized successfully');
    db = admin.firestore();
    adminInstance = admin;
  } else {
    // Firebase Admin SDK already initialized
    db = admin.firestore();
    adminInstance = admin;
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin SDK:', error);
  if (error instanceof Error && error.message.includes('Invalid PEM formatted message')) {
    console.error('Private key parsing error. Please check your FIREBASE_PRIVATE_KEY format.');
    console.error('Expected format: "-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"');
  }
  
  // Re-throw the error instead of falling back to mock
  throw error;
}

// Export the database and admin instances with proper TypeScript types
export { db, adminInstance as admin }; 
