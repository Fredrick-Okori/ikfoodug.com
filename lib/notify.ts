import "server-only";
import nodemailer from "nodemailer";

/**
 * Email alerts to the IK Food inbox when someone places an order or sends an enquiry.
 *
 * Sends through the info@ikfoodug.com Google Workspace account over SMTP. Configure in
 * .env.local (and in the hosting provider's environment variables):
 *
 *   SMTP_USER=info@ikfoodug.com
 *   SMTP_PASS=<a Google App Password for that account, 16 letters>
 *   NOTIFY_TO=info@ikfoodug.com          (optional; comma-separate to add more inboxes)
 *   SMTP_HOST / SMTP_PORT                (optional; default smtp.gmail.com:465)
 *
 * Without SMTP_USER/SMTP_PASS nothing is sent and a warning is logged; the submission itself
 * is still saved to Supabase, so no order or enquiry is ever lost to an email problem.
 */

const NOTIFY_TO = process.env.NOTIFY_TO || "info@ikfoodug.com";

let transporter: nodemailer.Transporter | null = null;
function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return transporter;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Strip line breaks so a value can't inject extra email headers. */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

type Row = [label: string, value: string | null | undefined];

function render(title: string, rows: Row[], note?: string) {
  const filled = rows.filter(([, v]) => v != null && String(v).trim() !== "") as [string, string][];
  const text = [title, "", ...filled.map(([k, v]) => `${k}: ${v}`), "", note ?? ""].join("\n").trim();
  const html = `<!doctype html><html><body style="margin:0;background:#faf6ee;font-family:Arial,Helvetica,sans-serif;color:#191d1f">
  <div style="max-width:600px;margin:0 auto;padding:28px 20px">
    <div style="background:#191d1f;color:#faf6ee;border-radius:14px 14px 0 0;padding:18px 22px">
      <div style="font-size:12px;letter-spacing:.04em;color:#9ce800;font-weight:bold">IK FOOD · WEBSITE</div>
      <div style="font-size:20px;font-weight:bold;margin-top:4px">${escapeHtml(title)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:0 0 14px 14px">
      ${filled
        .map(
          ([k, v]) => `<tr>
        <td style="padding:11px 22px;border-top:1px solid #ebdfc0;font-size:13px;color:#5f686d;width:34%;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:11px 22px;border-top:1px solid #ebdfc0;font-size:15px;white-space:pre-wrap">${escapeHtml(v)}</td>
      </tr>`
        )
        .join("")}
    </table>
    ${note ? `<p style="font-size:13px;color:#5f686d;margin:16px 4px 0">${escapeHtml(note)}</p>` : ""}
  </div></body></html>`;
  return { text, html };
}

async function send(subject: string, replyTo: string, title: string, rows: Row[]) {
  const t = getTransporter();
  if (!t) {
    console.warn(`[notify] SMTP_USER/SMTP_PASS not set; skipped email: ${subject}`);
    return false;
  }
  const { text, html } = render(title, rows, "Reply to this email to answer the customer directly.");
  try {
    await t.sendMail({
      from: `"IK Food Website" <${process.env.SMTP_USER}>`,
      to: NOTIFY_TO,
      replyTo: oneLine(replyTo),
      subject: oneLine(subject),
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error("[notify] email failed:", error instanceof Error ? error.message : error);
    return false;
  }
}

export interface OrderDetails {
  name: string;
  email: string;
  phone: string;
  country: string;
  product: string;
  isSample: boolean;
  quantity: string;
  unit: string;
  dateNeeded: string | null;
  region: string;
}

export function notifyOrder(o: OrderDetails) {
  const kind = o.isSample ? "Sample request" : "New order";
  return send(`${kind}: ${o.product} — ${o.quantity} ${o.unit} (${o.name}, ${o.country})`, o.email, kind, [
    ["Name", o.name],
    ["Email", o.email],
    ["Phone", o.phone],
    ["Country", o.country],
    ["Product", o.product],
    ["Order type", o.isSample ? "Sample request" : "Full order"],
    ["Quantity", `${o.quantity} ${o.unit}`],
    ["Date needed", o.dateNeeded],
    ["Site", o.region === "us" ? "IK Food USA (/us)" : "IK Food Uganda"],
  ]);
}

export interface EnquiryDetails {
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  enquiryType: string;
  message: string;
  region: string;
}

export function notifyEnquiry(q: EnquiryDetails) {
  return send(`New enquiry: ${q.enquiryType} (${q.name}${q.company ? `, ${q.company}` : ""})`, q.email, "New enquiry", [
    ["Name", q.name],
    ["Email", q.email],
    ["Company", q.company],
    ["Phone", q.phone],
    ["Enquiry type", q.enquiryType],
    ["Message", q.message],
    ["Site", q.region === "us" ? "IK Food USA (/us)" : "IK Food Uganda"],
  ]);
}
