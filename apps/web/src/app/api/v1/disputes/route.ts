import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';
import { PaginationSchema, parseOrThrow } from '@/server/validators/rekonSchemas';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = parseOrThrow(PaginationSchema, Object.fromEntries(url.searchParams.entries()));
    return okResponse(await rekonService.listDisputes(query));
  } catch (error) {
    return handleApiError(error);
  }
}
