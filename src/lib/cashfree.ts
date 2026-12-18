import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import type { Customer } from "@/lib/checkout-schema";

const API_VERSION = "2025-01-01";

export type CashfreeMode = "sandbox" | "production";

export const cashfreeMode = (): CashfreeMode =>
  process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";

export const cashfreeEnabled = () =>
  Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);

const baseUrl = () =>
  cashfreeMode() === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

function headers() {
  return {
    "Content-Type": "application/json",
    "x-api-version": API_VERSION,
    "x-client-id": process.env.CASHFREE_APP_ID ?? "",
    "x-client-secret": process.env.CASHFREE_SECRET_KEY ?? "",
  };
}

export type CashfreeOrderResponse = {
  cf_order_id: string;
  order_id: string;
  order_status: "ACTIVE" | "PAID" | "EXPIRED" | "TERMINATED" | "TERMINATION_REQUESTED";
  order_amount: number;
  order_currency: string;
  payment_session_id: string;
};

export type CashfreePayment = {
  cf_payment_id: string;
  payment_status: string;
  payment_amount: number;
  payment_group?: string;
};

/** Creates a Cashfree PG order and returns the payment_session_id for Web Redirect checkout. */
export async function createCashfreeOrder(params: {
  orderId: string;
  orderNumber: string;
  amountRupees: number;
  customer: Customer;
  origin: string;
}): Promise<CashfreeOrderResponse> {
  const cfOrderId = `${params.orderNumber}-${params.orderId.slice(0, 8)}`;
  const returnUrl = `${params.origin}/order/${params.orderId}?cf_order_id={order_id}`;
  const isHttps = params.origin.startsWith("https://");

  const payload = {
    order_id: cfOrderId,
    order_amount: Number(params.amountRupees.toFixed(2)),
    order_currency: "INR",
    customer_details: {
      customer_id: `cust_${params.customer.phone}`,
      customer_name: params.customer.name,
      customer_phone: params.customer.phone,
      ...(params.customer.email ? { customer_email: params.customer.email } : {}),
    },
    order_meta: {
      return_url: returnUrl,
      ...(isHttps ? { notify_url: `${params.origin}/api/cashfree/webhook` } : {}),
    },
  };

  const res = await fetch(`${baseUrl()}/orders`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cashfree order failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as CashfreeOrderResponse;
}

/** Fetches the latest order status directly from Cashfree PG. */
export async function fetchCashfreeOrder(cfOrderId: string): Promise<CashfreeOrderResponse> {
  const res = await fetch(`${baseUrl()}/orders/${encodeURIComponent(cfOrderId)}`, {
    method: "GET",
    headers: headers(),
    cache: "no-store",
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cashfree fetch order failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as CashfreeOrderResponse;
}

/** Fetches payment attempts for an order to retrieve cf_payment_id. */
export async function fetchCashfreePayments(cfOrderId: string): Promise<CashfreePayment[]> {
  const res = await fetch(`${baseUrl()}/orders/${encodeURIComponent(cfOrderId)}/payments`, {
    method: "GET",
    headers: headers(),
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => [])) as unknown;
  return Array.isArray(data) ? (data as CashfreePayment[]) : [];
}

/** Verifies Cashfree webhook HMAC-SHA256 signature (`timestamp + rawBody`, base64-encoded). */
export function verifyCashfreeWebhookSignature(rawBody: string, timestamp: string, signature: string) {
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!secret || !timestamp || !signature) return false;
  const expected = createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
