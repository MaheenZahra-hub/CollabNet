/**
 * @file logger.js
 * @description Structured request and error logger with automatic secret redaction.
 * ES Module syntax ("type": "module").
 */

const SENSITIVE_KEY_PATTERN = /(password|token|authorization|apikey|api_key|privatekey|private_key|secret|credential)/i;

/**
 * Recursively masks sensitive fields before logging to stdout/stderr.
 */
export const redactSensitive = (value, depth = 0) => {
  if (depth > 5 || value === null || value === undefined) return value;

  if (typeof value === 'string') {
    // Redact Bearer tokens or Google/Firebase API keys if embedded in strings
    return value
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
      .replace(/AIza[0-9A-Za-z\-_]{35}/g, '[REDACTED_API_KEY]');
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, depth + 1));
  }

  if (typeof value === 'object') {
    const sanitized = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = redactSensitive(val, depth + 1);
      }
    }
    return sanitized;
  }

  return value;
};

const formatEntry = (level, message, meta = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message: redactSensitive(message),
  };

  if (meta && Object.keys(meta).length > 0) {
    entry.meta = redactSensitive(meta);
  }

  return JSON.stringify(entry);
};

export const logger = {
  info(message, meta = {}) {
    console.log(formatEntry('INFO', message, meta));
  },

  warn(message, meta = {}) {
    console.warn(formatEntry('WARN', message, meta));
  },

  error(message, meta = {}) {
    console.error(formatEntry('ERROR', message, meta));
  },
};

/**
 * Express middleware that logs incoming API requests and response durations.
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const logFn = res.statusCode >= 500 ? logger.error : res.statusCode >= 400 ? logger.warn : logger.info;
    logFn(`${req.method} ${req.originalUrl}`, {
      statusCode: res.statusCode,
      durationMs,
      uid: req.user?.uid || null,
    });
  });
  next();
};

export default logger;