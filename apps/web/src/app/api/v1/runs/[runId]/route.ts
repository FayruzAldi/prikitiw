import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> }
) {
  try {
    const { runId } = await context.params;
    return okResponse(rekonService.getRunOrThrow(runId));
  } catch (error) {
    return handleApiError(error);
  }
}
