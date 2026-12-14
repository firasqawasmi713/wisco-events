interface EdgeResponse<T> {
  ok: boolean;
  status: number;
  data: T & { error?: string };
}

export async function callTicketCheckoutEdge<T>(
  payload: Record<string, unknown>
): Promise<EdgeResponse<T>> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serverSecret = process.env.WISCO_SERVER_SECRET;

  if (!supabaseUrl || !serverSecret) {
    throw new Error("Missing Supabase URL or WISCO_SERVER_SECRET environment variable.");
  }

  const endpoint = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/ticket-checkout`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-wisco-server-secret": serverSecret,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({
    error: "Unexpected response from reservation service.",
  }))) as T & { error?: string };

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}
