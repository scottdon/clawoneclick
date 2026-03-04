import winston from 'winston';
import path from 'path';
import fs from 'fs-extra';
import { app } from 'electron';

export class Logger {
  private static instance: Logger;
  private logger: winston.Logger;
  private logDir: string;

  private constructor() {
    // Determine log directory
    try {
      this.logDir = path.join(app.getPath('userData'), 'logs');
    } catch {
      // If app is not ready, use a default directory
      this.logDir = path.join(process.cwd(), 'logs');
    }

    fs.ensureDirSync(this.logDir);

    const logFile = path.join(this.logDir, 'clawoneclick.log');

    this.logger = winston.createLogger({
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.printf(({ timestamp, level, message, stack }) => {
          return `${timestamp} [${level.toUpperCase()}]: ${message}${stack ? '\n' + stack : ''}`;
        })
      ),
      transports: [
        new winston.transports.File({ filename: logFile }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message }) => {
              return `${timestamp} [${level}]: ${message}`;
            })
          ),
        }),
      ],
    });
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public info(message: string, ...args: any[]): void {
    this.logger.info(message, ...args);
  }

  public warn(message: string, ...args: any[]): void {
    this.logger.warn(message, ...args);
  }

  public error(message: string, ...args: any[]): void {
    this.logger.error(message, ...args);
  }

  public debug(message: string, ...args: any[]): void {
    this.logger.debug(message, ...args);
  }

  public getLogPath(): string {
    return this.logDir;
  }
}