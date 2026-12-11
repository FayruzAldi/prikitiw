import { handleApiError, okResponse } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';
import { DecisionSchema, parseOrThrow } from '@/server/validators/rekonSchemas';

export async function POST(
  request: Request,
  context: { params: Promise<{ approvalId: string }> }
) {
  try {
    const { approvalId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const dto = parseOrThrow(DecisionSchema, body);
    const result = await rekonService.submitApprovalDecision(approvalId, dto);
    return okResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
