// Accounts are native only (prompts/03).
export function useGoogleSignIn() {
  return {
    signIn: async () => {
      throw new Error('Google sign-in is only available in the mobile app.');
    },
    isSigningIn: false,
    isAvailable: false,
  };
}
