import { getSecurityHeaders, handleApiError } from '@/server/http/apiResponse';
import { rekonService } from '@/server/services/rekonService';

export async function GET(
  _request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  try {
    const { ticketId } = await context.params;
    const { fileName, buffer } = await rekonService.getDisputePdfOrThrow(ticketId);
    return new Response(buffer, {
      status: 200,
      headers: getSecurityHeaders({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        'Content-Length': String(buffer.byteLength),
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
