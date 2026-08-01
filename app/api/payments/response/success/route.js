import { handlePaymentBrowserResponse } from '../../../../../lib/payment-response';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return handlePaymentBrowserResponse(request, 'success');
}

export async function POST(request) {
  return handlePaymentBrowserResponse(request, 'success');
}
