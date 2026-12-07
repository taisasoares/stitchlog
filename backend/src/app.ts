import 'dotenv/config';
import { loadConfig } from './config';
import { createApp } from './create-app';

const config = loadConfig();

createApp().listen(config.port, (error?: Error) => {
  if (error) {
    console.error(`Não foi possível abrir a porta ${config.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`🧶 Servidor StitchLog rodando com sucesso na porta ${config.port}`);
});
