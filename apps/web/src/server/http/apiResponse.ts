import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status = 500, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super('VALIDATION_ERROR', message, 422, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super('NOT_FOUND', message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
  }
}

export function getSecurityHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  };
}

export function okResponse<T extends Record<string, unknown>>(data: T, status = 200) {
  const meta = {
    requestId: randomUUID(),
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(
    {
      ok: true,
      ...data,
      data,
      meta,
    },
    {
      status,
      headers: getSecurityHeaders(),
    }
  );
}

export function handleApiError(error: unknown) {
  const meta = {
    requestId: randomUUID(),
    timestamp: new Date().toISOString(),
  };

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
        meta,
      },
      {
        status: error.status,
        headers: getSecurityHeaders(),
      }
    );
  }

  const message = error instanceof Error ? error.message : 'Unexpected internal server error';
  console.error('[API_ERROR]', message);

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Terjadi kesalahan internal pada server.',
      },
      meta,
    },
    {
      status: 500,
      headers: getSecurityHeaders(),
    }
  );
}
