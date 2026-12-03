export const hasRequestChangesReason = (reason) => (
  typeof reason === 'string' && reason.trim().length > 0
);
