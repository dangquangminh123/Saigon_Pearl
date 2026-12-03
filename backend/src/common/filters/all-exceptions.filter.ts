import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      if (typeof raw === 'object' && raw !== null) {
        const body = raw as Record<string, unknown>;
        const message = Array.isArray(body.message)
          ? body.message.join('; ')
          : typeof body.message === 'string'
            ? body.message
            : exception.message;
        const code =
          typeof body.error === 'string' && body.error !== 'Bad Request'
            ? body.error
            : this.defaultErrorCode(status);

        response.status(status).json({
          ok: false,
          error: code,
          message,
        });
        return;
      }

      response.status(status).json({
        ok: false,
        error: this.defaultErrorCode(status),
        message: typeof raw === 'string' ? raw : exception.message,
      });
      return;
    }

    // Handle Multer Payload Too Large & Prisma known constraint codes safely without leaking internals
    if (typeof exception === 'object' && exception !== null) {
      const errObj = exception as { code?: string; name?: string };
      if (errObj.code === 'LIMIT_FILE_SIZE') {
        response.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
          ok: false,
          error: 'FILE_TOO_LARGE',
          message: 'Ảnh tải lên vượt quá dung lượng tối đa 3 MiB.',
        });
        return;
      }
      if (errObj.code === 'P2002') {
        response.status(HttpStatus.CONFLICT).json({
          ok: false,
          error: 'DUPLICATE_RESOURCE',
          message: 'Dữ liệu này đã tồn tại trong hệ thống.',
        });
        return;
      }
      if (errObj.code === 'P2003') {
        response.status(HttpStatus.CONFLICT).json({
          ok: false,
          error: 'RESOURCE_IN_USE',
          message: 'Tài nguyên đang được sử dụng và không thể xóa.',
        });
        return;
      }
    }

    // Log internal error type only (never dump raw credentials or request cookies)
    this.logger.error(
      exception instanceof Error ? `${exception.name}: ${exception.message}` : 'Unhandled error',
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      ok: false,
      error: 'INTERNAL_ERROR',
      message: 'Hệ thống đang bận, vui lòng thử lại sau ít phút.',
    });
  }

  private defaultErrorCode(status: number): string {
    switch (status) {
      case 400:
        return 'VALIDATION_ERROR';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 413:
        return 'FILE_TOO_LARGE';
      case 415:
        return 'UNSUPPORTED_MEDIA_TYPE';
      case 429:
        return 'RATE_LIMITED';
      case 503:
        return 'SERVICE_UNAVAILABLE';
      default:
        return 'REQUEST_FAILED';
    }
  }
}
