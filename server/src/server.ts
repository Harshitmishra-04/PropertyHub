import { app, prisma } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

const port = env.port;
let server: ReturnType<typeof app.listen>;
void prisma.$connect().then(() => {
  server = app.listen(port, () => logger.info("server_started", { port, environment: env.nodeEnv }));
}).catch((error: unknown) => {
  logger.error("server_start_failed", { errorName: error instanceof Error ? error.name : "Error" });
  process.exitCode = 1;
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("server_shutdown", { signal });
  if (!server) {
    await prisma.$disconnect();
    return;
  }
  server.close(async (error) => {
    try {
      await prisma.$disconnect();
      process.exitCode = error ? 1 : 0;
    } catch (disconnectError) {
      logger.error("prisma_disconnect_failed", { errorName: disconnectError instanceof Error ? disconnectError.name : "Error" });
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
