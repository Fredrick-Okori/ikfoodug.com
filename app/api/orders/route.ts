import { supabase } from "@/lib/supabase";
import { notifyOrder } from "@/lib/notify";
import { isBot, isEmail, json, regionOf, str } from "@/lib/submissions";

/**
 * Place an order: saves it to Supabase (the admin dashboard reads it from there), then emails
 * the IK Food inbox. An email failure never loses the order: it is saved first.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  // Pretend success to bots so they don't retry.
  if (isBot(body)) return json({ ok: true });

  const order = {
    name: str(body.name),
    email: str(body.email),
    phone: str(body.phone, 50),
    country: str(body.country, 100),
    product: str(body.product, 100),
    isSample: body.isSample === true,
    quantity: str(body.quantity, 50),
    unit: str(body.unit, 20) || "kg",
    dateNeeded: str(body.dateNeeded, 20) || null,
    region: regionOf(body.region),
  };

  if (!order.name || !order.phone || !order.country || !order.product || !order.quantity || !order.dateNeeded) {
    return json({ error: "Please fill in all the fields." }, 400);
  }
  if (!isEmail(order.email)) return json({ error: "Please enter a valid email address." }, 400);

  const { error } = await supabase.from("orders").insert({
    name: order.name,
    email: order.email,
    phone: order.phone,
    country: order.country,
    product: order.product,
    is_sample: order.isSample,
    quantity: order.quantity,
    unit: order.unit,
    date_needed: order.dateNeeded,
    // The column defaults to "ug", so Uganda orders keep working before the region migration runs.
    ...(order.region !== "ug" && { region: order.region }),
  });
  if (error) {
    console.error("Order insert failed:", error.message);
    return json({ error: "We couldn't send your order. Please try again or email us." }, 500);
  }

  await notifyOrder(order);
  return json({ ok: true });
}
