import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';
import { PaginationSchema, StartRunSchema, parseOrThrow } from '@/server/validators/rekonSchemas';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = parseOrThrow(PaginationSchema, Object.fromEntries(url.searchParams.entries()));
    return okResponse(rekonService.listRuns(query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const dto = parseOrThrow(StartRunSchema, body);
    const result = await rekonService.startAuditRun(dto);
    return okResponse(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
