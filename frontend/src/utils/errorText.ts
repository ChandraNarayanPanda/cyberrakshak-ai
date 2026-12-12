export const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.')
