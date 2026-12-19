type LogLevel = 'info' | 'warn' | 'error';

function emit(level: LogLevel, event: string, context?: Record<string, unknown>) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(context ? { context } : {}),
  };
  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else if (process.env.NODE_ENV !== 'test') {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, context?: Record<string, unknown>) => emit('info', event, context),
  warn: (event: string, context?: Record<string, unknown>) => emit('warn', event, context),
  error: (event: string, error?: unknown, context?: Record<string, unknown>) => {
    const errDetails =
      error instanceof Error
        ? { message: error.message, name: error.name }
        : error !== undefined
        ? { raw: String(error) }
        : undefined;
    emit('error', event, {
      ...context,
      ...(errDetails ? { error: errDetails } : {}),
    });
  },
};
