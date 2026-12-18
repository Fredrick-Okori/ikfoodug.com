import { supabase } from "@/lib/supabase";
import { notifyEnquiry } from "@/lib/notify";
import { MAX, isBot, isEmail, json, regionOf, str } from "@/lib/submissions";

/**
 * Contact-page enquiry: saves it to Supabase (the admin dashboard reads it from there), then
 * emails the IK Food inbox. An email failure never loses the enquiry: it is saved first.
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

  const enquiry = {
    name: str(body.name),
    email: str(body.email),
    company: str(body.company) || null,
    phone: str(body.phone, 50) || null,
    enquiryType: str(body.enquiryType, 100),
    message: str(body.message, MAX.message),
    region: regionOf(body.region),
  };

  if (!enquiry.name || !enquiry.enquiryType || !enquiry.message) {
    return json({ error: "Please fill in all the required fields." }, 400);
  }
  if (!isEmail(enquiry.email)) return json({ error: "Please enter a valid email address." }, 400);

  const { error } = await supabase.from("enquiries").insert({
    name: enquiry.name,
    email: enquiry.email,
    company: enquiry.company,
    phone: enquiry.phone,
    enquiry_type: enquiry.enquiryType,
    message: enquiry.message,
    // The column defaults to "ug", so Uganda enquiries keep working before the region migration runs.
    ...(enquiry.region !== "ug" && { region: enquiry.region }),
  });
  if (error) {
    console.error("Enquiry insert failed:", error.message);
    return json({ error: "We couldn't send your message. Please try again or email us." }, 500);
  }

  await notifyEnquiry(enquiry);
  return json({ ok: true });
}
