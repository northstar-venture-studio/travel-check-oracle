// Travel Check Oracle — LangChain.js tools over the HTTP API, with x402 payment requirements surfaced.
// MIT. Node >= 18. Requires @langchain/core and zod (see package.json).
//
// These tools never pay automatically. While the free tier lasts, a call returns the signed result.
// After the free tier, the service answers HTTP 402; the tool returns the decoded x402 v2 payment
// requirements so the calling agent (or its wallet) can decide whether to pay.
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

export const BASE_URL = process.env.TRAVEL_CHECK_BASE_URL || "https://travelcheck.northstarventurestudio.com";

function decodePaymentRequired(header) {
  if (!header) return null;
  try {
    return JSON.parse(Buffer.from(header, "base64").toString("utf8"));
  } catch {
    try {
      return JSON.parse(header);
    } catch {
      return { raw: header };
    }
  }
}

export async function callTravelCheck(tool, input, { paymentSignature } = {}) {
  const headers = { "content-type": "application/json" };
  if (paymentSignature) headers["PAYMENT-SIGNATURE"] = paymentSignature;
  const res = await fetch(`${BASE_URL}/v1/${tool}`, { method: "POST", headers, body: JSON.stringify(input) });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (res.status === 402) {
    return {
      status: 402,
      payment_required: true,
      payment: decodePaymentRequired(res.headers.get("payment-required")),
      body,
      note: "Free tier exhausted. Pay $0.005 USDC on Base via x402 and retry with a PAYMENT-SIGNATURE header.",
    };
  }
  return { status: res.status, ...body };
}

const entrySchema = z.object({
  passport: z.string().describe("Passport nationality as ISO 3166-1 alpha-2, alpha-3, or English country name. Example: US."),
  destination: z.string().describe("Destination country as ISO 3166-1 alpha-2, alpha-3, or English country name. Example: JP."),
  stay_days: z.number().int().min(1).max(3650).optional().describe("Optional planned stay in days."),
});

const layoverSchema = z.object({
  arrival_airport: z.string().describe("IATA code of the airport where the inbound flight arrives. Example: JFK."),
  departure_airport: z.string().optional().describe("IATA code of the onward departure airport. Defaults to arrival_airport."),
  connection_minutes: z.number().int().min(0).max(10080).optional().describe("Scheduled connection length in minutes."),
  arrival_utc: z.string().optional().describe("Inbound arrival instant in UTC (ISO 8601)."),
  departure_utc: z.string().optional().describe("Onward departure instant in UTC (ISO 8601)."),
  crosses_border: z.boolean().optional(),
  separate_tickets: z.boolean().optional(),
  checked_bags: z.boolean().optional(),
});

export const checkEntryRequirements = new DynamicStructuredTool({
  name: "check_entry_requirements",
  description:
    "Use before booking international travel: look up the visa / entry requirement for a passport nationality into a destination, flag stays longer than the permitted visit, and return the cited official source plus an Ed25519-signed receipt.",
  schema: entrySchema,
  func: async (input) => JSON.stringify(await callTravelCheck("check_entry_requirements", input)),
});

export const checkLayoverFeasibility = new DynamicStructuredTool({
  name: "check_layover_feasibility",
  description:
    "Use before booking a connecting itinerary: decide whether a layover is feasible, tight, or infeasible from the connection length, airport change, border crossing, separate tickets, and checked bags. Advisory only, with an Ed25519-signed receipt.",
  schema: layoverSchema,
  func: async (input) => JSON.stringify(await callTravelCheck("check_layover_feasibility", input)),
});

export const travelCheckTools = [checkEntryRequirements, checkLayoverFeasibility];

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const entry = await checkEntryRequirements.invoke({ passport: "US", destination: "JP", stay_days: 10 });
  const layover = await checkLayoverFeasibility.invoke({
    arrival_airport: "JFK",
    departure_airport: "LGA",
    connection_minutes: 150,
    crosses_border: true,
    checked_bags: true,
  });
  console.log(entry);
  console.log(layover);
}
