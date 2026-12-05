import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyASEudFzqlZImddy5j_7qnxgzSaFR3yrnI",
  authDomain: "ingredo-ai.firebaseapp.com",
  projectId: "ingredo-ai",
  storageBucket: "ingredo-ai.firebasestorage.app",
  messagingSenderId: "635846554817",
  appId: "1:635846554817:web:1270884d77b2f2d42d9040",
  measurementId: "G-ZX0608JNBH"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGooglePopup() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}