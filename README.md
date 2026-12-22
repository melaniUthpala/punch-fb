# PUNCH (React + TanStack Router + Firebase)
1. `npm install`
2. Copy `.env.example` to `.env` and paste your Firebase web config (apiKey, authDomain, projectId, appId).
3. Firebase console: Authentication -> Email/Password ON; Firestore -> Rules -> paste `firestore.rules` -> Publish.
4. `npm run dev` -> http://localhost:5173
5. Deploy: Vercel (Vite). Add the 4 env vars. `vercel.json` rewrites everything to index.html.
