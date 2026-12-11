import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';

export async function GET() {
  try {
    return okResponse(rekonService.getAnalytics());
  } catch (error) {
    return handleApiError(error);
  }
}
