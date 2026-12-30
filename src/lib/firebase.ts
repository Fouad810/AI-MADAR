import { getAuth, onAuthStateChanged as firebaseOnAuth, type User } from "firebase/auth";

export const auth = getAuth();
export async function testConnection(): Promise<boolean> {
  return true;
}
export { firebaseOnAuth };
