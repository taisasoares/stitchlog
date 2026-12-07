const LOCAL_HOSTS = new Set(['', 'localhost', '127.0.0.1', '[::1]', '::1']);

export function assertSeedAllowed(env: NodeJS.ProcessEnv): void {
  if (!env.DATABASE_URL) throw new Error('Variável de ambiente DATABASE_URL é obrigatória.');
  if (env.ALLOW_SEED === 'true') return;

  const url = new URL(env.DATABASE_URL);
  const host = url.searchParams.get('host') ?? url.hostname;
  if (env.NODE_ENV !== 'production' && (host.startsWith('/') || LOCAL_HOSTS.has(host))) return;

  throw new Error(
    'A seed apaga todos os dados e só roda em um banco local fora de produção. '
    + 'Para rodar mesmo assim, defina ALLOW_SEED=true.',
  );
}
