type CompleteAuthenticationDependencies = {
  markUserAsAuthenticated: (email?: string) => void;
  onEventSourceChanged: () => void;
  refreshUserMetadata: () => Promise<unknown> | unknown;
  useSession: () => {
    setAuthenticated: (isAuthenticated: boolean) => void;
  };
};

export function createUseCompleteAuthentication(
  dependencies: CompleteAuthenticationDependencies,
) {
  return function useCompleteAuthenticationWithDependencies() {
    const { setAuthenticated } = dependencies.useSession();

    return async ({
      email,
      onComplete,
    }: {
      email?: string;
      onComplete?: () => void;
    }) => {
      dependencies.markUserAsAuthenticated(email);
      setAuthenticated(true);

      void dependencies.refreshUserMetadata();

      dependencies.onEventSourceChanged();
      onComplete?.();
    };
  };
}
