import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';

export async function GET() {
  try {
    return okResponse(rekonService.getHealth());
  } catch (error) {
    return handleApiError(error);
  }
}
