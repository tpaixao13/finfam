import { LoggerModule } from 'nestjs-pino';
import type { Params } from 'nestjs-pino';
import type { IncomingMessage } from 'http';

export const pinoLoggerModule = LoggerModule.forRoot({
  pinoHttp: {
    level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),

    // Pretty-print only in development
    transport:
      process.env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty', options: { colorize: true, singleLine: true } }
        : undefined,

    // Redact sensitive fields from all log lines
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.currentPassword',
        'req.body.newPassword',
        'req.body.botToken',
      ],
      censor: '[REDACTED]',
    },

    // Attach userId + tenantId to every HTTP request log line
    customProps: (req: IncomingMessage) => {
      const r = req as IncomingMessage & { user?: { userId?: string; tenantId?: string } };
      return {
        userId:   r.user?.userId,
        tenantId: r.user?.tenantId,
      };
    },

    // Minimal request serializer
    serializers: {
      req(req: IncomingMessage & { id?: unknown; method?: string; url?: string }) {
        return { id: req.id, method: req.method, url: req.url };
      },
      res(res: { statusCode: number }) {
        return { statusCode: res.statusCode };
      },
    },

    // Suppress successful health check logs (too noisy)
    autoLogging: {
      ignore: (req: IncomingMessage & { url?: string }) =>
        req.url?.startsWith('/api/v1/health') ?? false,
    },
  },
} satisfies Params);
