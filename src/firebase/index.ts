export const useAuth = () => ({
  signOut: () => {
    // Use form submission to follow the redirect naturally
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '/api/auth/signout';
    document.body.appendChild(form);
    form.submit();
  }
});

export const useFirestore = () => ({});
export const useUser = () => ({ user: { uid: 'local-sqlite', displayName: 'Lucas Reis Moraes', email: 'tecnico@anytime.com.br' }, isUserLoading: false, userError: null });
export const useCollection = () => ({ data: [], isLoading: false, error: null });
export const useMemoFirebase = (fn: any, deps: any[]) => null;
export const useDoc = () => ({ data: null, isLoading: false, error: null });
export const setDocumentNonBlocking = async () => {};
export const addDocumentNonBlocking = async () => {};
export const updateDocumentNonBlocking = async () => {};
export const updateDoc = async (..._args: any[]) => {};
export const deleteDocumentNonBlocking = async () => {};
export const initializeFirebase = () => ({ firestore: {} });
