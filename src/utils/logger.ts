export type LogLevel = "debug" | "info" | "warn" | "error";

export interface Logger {
  debug: (message: string, meta?: Record<string, unknown>) => void;
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
}

const levelOrder: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

export function createLogger(level: LogLevel = "info"): Logger {
  const minLevel = levelOrder[level] ?? levelOrder.info;

  const write = (msgLevel: LogLevel, message: string, meta?: Record<string, unknown>) => {
    if (levelOrder[msgLevel] < minLevel) return;
    const payload = meta ? ` ${JSON.stringify(meta)}` : "";
    const line = `[${msgLevel.toUpperCase()}] ${message}${payload}`;
    if (msgLevel === "error") {
      console.error(line);
    } else {
      console.log(line);
    }
  };

  return {
    debug: (message, meta) => write("debug", message, meta),
    info: (message, meta) => write("info", message, meta),
    warn: (message, meta) => write("warn", message, meta),
    error: (message, meta) => write("error", message, meta)
  };
}

export function getLogLevelFromEnv(value?: string): LogLevel {
  if (!value) return "info";
  const normalized = value.toLowerCase();
  if (normalized === "debug" || normalized === "info" || normalized === "warn" || normalized === "error") {
    return normalized;
  }
  return "info";
}
