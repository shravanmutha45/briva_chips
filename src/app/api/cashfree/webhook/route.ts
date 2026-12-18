import { NextResponse } from "next/server";
import { verifyCashfreeWebhookSignature } from "@/lib/cashfree";
import { findByCashfreeOrderId, updateOrder } from "@/lib/orders";

/** Cashfree PG webhook listener for asynchronous payment confirmation. */
export async function POST(req: Request) {
  const raw = await req.text();
  const timestamp = req.headers.get("x-webhook-timestamp") ?? "";
  const signature = req.headers.get("x-webhook-signature") ?? "";

  if (!verifyCashfreeWebhookSignature(raw, timestamp, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    type?: string;
    data?: {
      order?: { order_id?: string; order_amount?: number };
      payment?: { cf_payment_id?: string; payment_status?: string };
    };
  };

  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (event.type === "PAYMENT_SUCCESS_WEBHOOK") {
    const cfOrderId = event.data?.order?.order_id;
    const cfPaymentId = event.data?.payment?.cf_payment_id;
    if (cfOrderId) {
      const order = await findByCashfreeOrderId(cfOrderId);
      if (order && order.status === "pending") {
        await updateOrder(order.id, {
          status: "paid",
          ...(cfPaymentId ? { cashfreePaymentId: String(cfPaymentId) } : {}),
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
