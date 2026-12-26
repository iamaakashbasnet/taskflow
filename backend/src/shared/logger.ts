import pino, { type LoggerOptions } from 'pino';
import { env } from '@/config/env';

const options: LoggerOptions = {
  level: env.LOG_LEVEL,
  base: { service: 'taskflow-backend', env: env.NODE_ENV },
};

if (env.NODE_ENV === 'development') {
  options.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:HH:MM:ss',
      ignore: 'pid,hostname,service,env',
    },
  };
}

export const logger = pino(options);
