import 'dotenv/config';

const telemetryEnabled = process.env.OTEL_SDK_DISABLED !== 'true'
  && Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT || process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT);

const telemetry = telemetryEnabled ? (await import('./telemetry.js')).startTelemetry() : undefined;

try {
  const { startServer } = await import('./server.js');
  const stopServer = await startServer();

  const shutdown = async () => {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);

    try {
      await stopServer();
    } finally {
      await telemetry?.shutdown();
    }
  };

  const stop = () => {
    shutdown().catch(error => {
      console.error('Shutdown failed', error);
      process.exitCode = 1;
    });
  };

  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  await telemetry?.shutdown();
  throw error;
}
