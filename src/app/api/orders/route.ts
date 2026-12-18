import { NextResponse } from "next/server";
import { orderRequestSchema } from "@/lib/checkout-schema";
import { cashfreeEnabled, cashfreeMode, createCashfreeOrder } from "@/lib/cashfree";
import { createOrder, priceItems, updateOrder } from "@/lib/orders";

function resolveOrigin(req: Request) {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (envUrl) return envUrl;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your details", fields: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { customer, items } = parsed.data;
  // Never trust client prices – recompute from the server-side config.
  const priced = priceItems(items);
  if (priced.total <= 0) return NextResponse.json({ error: "Your cart is empty" }, { status: 422 });

  const useCashfree = cashfreeEnabled();
  const order = await createOrder({
    customer,
    items: priced.items,
    subtotal: priced.subtotal,
    delivery: priced.delivery,
    total: priced.total,
    paymentMode: useCashfree ? "cashfree" : "test",
  });

  if (!useCashfree) {
    // Test mode: no payment keys configured yet, so the order is accepted straight away.
    await updateOrder(order.id, { status: "paid" });
    return NextResponse.json({ orderId: order.id, testMode: true });
  }

  try {
    const cf = await createCashfreeOrder({
      orderId: order.id,
      orderNumber: order.orderNumber,
      amountRupees: priced.total,
      customer,
      origin: resolveOrigin(req),
    });

    await updateOrder(order.id, {
      cashfreeOrderId: cf.order_id,
      paymentSessionId: cf.payment_session_id,
    });

    return NextResponse.json({
      orderId: order.id,
      cashfree: {
        mode: cashfreeMode(),
        paymentSessionId: cf.payment_session_id,
        orderId: cf.order_id,
      },
    });
  } catch (err) {
    console.error(err);
    await updateOrder(order.id, { status: "cancelled" });
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
}
