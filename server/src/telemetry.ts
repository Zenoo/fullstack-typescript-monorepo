import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { PrismaInstrumentation } from '@prisma/instrumentation';

export function startTelemetry() {
  const sdk = new NodeSDK({
    serviceName: process.env.OTEL_SERVICE_NAME || 'fullstack-typescript-monorepo',
    traceExporter: new OTLPTraceExporter(),
    metricReaders: process.env.OTEL_METRICS_EXPORTER?.trim() ? undefined : [],
    instrumentations: [
      new HttpInstrumentation(),
      new ExpressInstrumentation(),
      new PrismaInstrumentation(),
    ],
  });

  sdk.start();

  return sdk;
}
