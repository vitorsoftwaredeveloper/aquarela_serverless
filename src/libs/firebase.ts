import { cert, initializeApp, getApps, App } from "firebase-admin/app";
import { getMessaging, Messaging } from "firebase-admin/messaging";
import { readSecret } from "./secret";

let app: App | null = null;

const getFirebaseApp = async (): Promise<App> => {
  if (!app) {
    const existente = getApps()[0];
    if (existente) {
      app = existente;
    } else {
      const serviceAccount = JSON.parse(
        await readSecret("FIREBASE_SERVICE_ACCOUNT"),
      );
      app = initializeApp({ credential: cert(serviceAccount) });
    }
  }
  return app;
};

export const getMessagingClient = async (): Promise<Messaging> => {
  const firebaseApp = await getFirebaseApp();
  return getMessaging(firebaseApp);
};
