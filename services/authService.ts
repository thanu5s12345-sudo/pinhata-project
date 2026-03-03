import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "../lib/firebase";

// 🔐 Register
export const registerUser = async (
  email: string,
  password: string,
  displayName: string
) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = userCredential.user;

    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      email: user.email,
      displayName,
      height: null,
      fitType: null,
      styleTags: [],
      isPremium: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { success: true, uid: user.uid };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// 🔑 Login
export const loginUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    return { success: true, user: userCredential.user };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// 📦 Get Profile
export const getUserProfile = async (uid: string) => {
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { success: true, data: docSnap.data() };
    } else {
      return { success: false, error: "No profile found" };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// 🚪 Logout
export const logoutUser = async () => {
  await signOut(auth);
};

// ✏️ Update Profile
export const updateUserProfile = async (uid: string, data: any) => {
  try {
    const docRef = doc(db, "users", uid);

    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};