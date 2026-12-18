import { NextResponse } from "next/server";
import { cashfreeEnabled, fetchCashfreeOrder, fetchCashfreePayments } from "@/lib/cashfree";
import { getOrder, updateOrder } from "@/lib/orders";

/** Verifies an order's payment status directly with Cashfree PG. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status === "paid") {
    return NextResponse.json({ ok: true, status: order.status });
  }

  if (order.paymentMode !== "cashfree" || !order.cashfreeOrderId || !cashfreeEnabled()) {
    return NextResponse.json({ error: "Payment cannot be verified" }, { status: 400 });
  }

  try {
    const cfOrder = await fetchCashfreeOrder(order.cashfreeOrderId);
    if (cfOrder.order_status === "PAID" && Math.round(cfOrder.order_amount) === Math.round(order.total)) {
      const payments = await fetchCashfreePayments(order.cashfreeOrderId);
      const successPayment = payments.find((p) => p.payment_status === "SUCCESS");
      await updateOrder(id, {
        status: "paid",
        cashfreePaymentId: successPayment?.cf_payment_id,
      });
      return NextResponse.json({ ok: true, status: "paid" });
    }

    return NextResponse.json({ ok: false, status: cfOrder.order_status });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not verify payment" }, { status: 502 });
  }
}
