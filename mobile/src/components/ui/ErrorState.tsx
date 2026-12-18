import { EmptyState } from './EmptyState';

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <EmptyState actionLabel={onRetry ? 'Tentar de novo' : undefined} message={message} onAction={onRetry} title="Algo deu errado" />;
}
