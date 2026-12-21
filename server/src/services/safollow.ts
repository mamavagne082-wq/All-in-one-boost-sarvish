const getApiUrl = () =>
  process.env.SAFOLLOW_API_URL?.trim() || 'https://www.safollow.com/api/v2';

const getApiKey = () => process.env.SAFOLLOW_API_KEY?.trim() || '';

async function callSafollow<T = Record<string, unknown>>(
  params: Record<string, string | number | undefined>
): Promise<T> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('SAFOLLOW_API_KEY is not configured in server environment variables.');
  }

  const body = new URLSearchParams();
  body.append('key', apiKey);

  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== '') {
      body.append(k, String(v));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(getApiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => null)) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data?.error || `SAFollow HTTP Error: ${res.status}`);
    }
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      throw new Error(String(data.error));
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export interface SafollowServiceItem {
  service: number | string;
  name: string;
  type?: string;
  category?: string;
  rate?: string;
  min?: string;
  max?: string;
  refill?: boolean;
  cancel?: boolean;
}

export const safollowApi = {
  // 1. Fetch all available SAFollow services
  getServices: () => callSafollow<SafollowServiceItem[]>({ action: 'services' }),

  // 2. Submit a new order to SAFollow
  addOrder: (serviceId: string | number, url: string, quantity: number, comments?: string) =>
    callSafollow<{ order?: number | string; error?: string }>({
      action: 'add',
      service: serviceId,
      link: url,
      url,
      quantity,
      comments,
    }),

  // 3. Check a single order status
  getOrderStatus: (orderId: string | number) =>
    callSafollow<{
      charge?: string;
      start_count?: string;
      status?: string;
      remains?: string;
      currency?: string;
    }>({ action: 'status', order: orderId }),

  // 4. Check multiple order statuses (max 100)
  getMultipleStatuses: (orderIds: (string | number)[]) =>
    callSafollow<Record<string, unknown>>({
      action: 'status',
      orders: orderIds.slice(0, 100).join(','),
    }),

  // 5. Request a refill
  createRefill: (orderId: string | number) =>
    callSafollow<{ refill?: number | string; error?: string }>({
      action: 'refill',
      order: orderId,
    }),

  // 6. Check refill status
  getRefillStatus: (refillId: string | number) =>
    callSafollow<{ status?: string }>({ action: 'refill_status', refill: refillId }),

  // 7. Check SAFollow account balance
  getBalance: () =>
    callSafollow<{ balance?: string; currency?: string }>({ action: 'balance' }),
};
