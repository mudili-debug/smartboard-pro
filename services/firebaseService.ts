import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  onSnapshot, 
  Firestore, 
  DocumentSnapshot,
  getDoc
} from 'firebase/firestore';
import { getAuth, signInWithCustomToken, Auth, User } from 'firebase/auth';
import { BoardData } from '../types';

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;

export interface StorageStatus {
  isConnected: boolean;
  userId: string | null;
  lastSynced: Date | null;
  error: string | null;
}

// Initialize Firebase using the global variables specified in requirements
export const initFirebase = async (): Promise<{ success: boolean; error?: string }> => {
  try {
    // Check if globals exist (defensive coding)
    if (!window.__firebase_config || !window.__app_id) {
      console.warn("Firebase globals missing. Running in local-only mode.");
      return { success: false, error: "Configuration missing" };
    }

    const firebaseConfig = JSON.parse(window.__firebase_config);
    
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }

    db = getFirestore(app);
    auth = getAuth(app);

    if (window.__initial_auth_token) {
      await signInWithCustomToken(auth, window.__initial_auth_token);
    } else {
        // Fallback for demo purposes if token missing but config exists
        console.warn("No auth token provided.");
    }

    return { success: true };
  } catch (err: any) {
    console.error("Firebase initialization failed:", err);
    return { success: false, error: err.message };
  }
};

export const subscribeToBoard = (
  userId: string, 
  onUpdate: (data: BoardData | null) => void,
  onError: (error: string) => void
) => {
  if (!db) return () => {};

  const docRef = doc(db, 'boards', userId);
  
  const unsubscribe = onSnapshot(docRef, (snapshot: DocumentSnapshot) => {
    if (snapshot.exists()) {
      try {
        const rawData = snapshot.data();
        if (rawData && rawData.boardData) {
          // Requirement: boardData is stored as a JSON string
          const parsedData = JSON.parse(rawData.boardData) as BoardData;
          onUpdate(parsedData);
        } else {
          onUpdate(null);
        }
      } catch (e) {
        console.error("Failed to parse board data", e);
        onError("Data corruption detected");
      }
    } else {
      onUpdate(null); // New board
    }
  }, (err) => {
    console.error("Snapshot listener error:", err);
    onError(err.message);
  });

  return unsubscribe;
};

export const saveBoardData = async (userId: string, data: BoardData): Promise<boolean> => {
  if (!db) return false;

  try {
    const docRef = doc(db, 'boards', userId);
    // Requirement: Store as string
    const stringifiedData = JSON.stringify(data);
    
    await setDoc(docRef, {
      boardData: stringifiedData,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    
    return true;
  } catch (err) {
    console.error("Error saving board:", err);
    throw err;
  }
};

export const getCurrentUser = (): User | null => {
  return auth?.currentUser || null;
};

export const isFirebaseAvailable = () => !!db;