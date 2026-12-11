import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';

export async function GET() {
  try {
    return okResponse(rekonService.listWebhookReceipts());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return okResponse(rekonService.receiveMockWebhook(payload), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
