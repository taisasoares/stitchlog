interface DatabaseError {
  code?: string;
  constraint?: string;
}

function violates(error: unknown, code: string, constraints: string[]): boolean {
  const databaseError = error as DatabaseError | null | undefined;
  return databaseError?.code === code && constraints.includes(databaseError.constraint ?? '');
}

export const isUniqueViolation = (error: unknown, ...constraints: string[]): boolean => (
  violates(error, '23505', constraints)
);

export const isForeignKeyViolation = (error: unknown, ...constraints: string[]): boolean => (
  violates(error, '23503', constraints)
);
