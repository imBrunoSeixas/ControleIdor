import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = isHttpException ? exception.getResponse() : null;

    const message =
      typeof body === 'string'
        ? body
        : (body as any)?.message ?? (exception as Error)?.message ?? 'Erro interno do servidor';
    const details = typeof body === 'object' ? (body as any)?.message : undefined;

    if (!isHttpException) {
      this.logger.error((exception as Error)?.stack ?? exception);
    }

    response.status(status).json({
      statusCode: status,
      message: Array.isArray(message) ? 'Erro de validação' : message,
      details: Array.isArray(message) ? message : Array.isArray(details) ? details : undefined,
      path: ctx.getRequest().url,
      timestamp: new Date().toISOString(),
    });
  }
}
