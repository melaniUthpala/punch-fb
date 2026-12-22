// Server functions now run directly in the browser against Firestore (secured by firestore.rules).
export const useServerFn = <T,>(fn: T): T => fn;
