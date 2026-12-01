// Accounts are native only (prompts/03).
export function useAppleSignIn() {
  return {
    signIn: async () => {
      throw new Error('Sign in with Apple is only available in the iPhone app.');
    },
    isSigningIn: false,
    isAvailable: false,
  };
}
