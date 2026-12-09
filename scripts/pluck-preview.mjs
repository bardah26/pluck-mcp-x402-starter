// Pluck free-preview client — dependency-free, Node >= 18.
// Calls the free /api/v1/* preview mirrors (no key) and shows the live
// x402 402 challenge for the paid endpoint. No payment, no signup.
//
//   node scripts/pluck-preview.mjs
//   node scripts/pluck-preview.mjs <domain> <email> <owner/repo>

const BASE = "https://plucklive.com";

async function getJson(path) {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  const text = await res.text();
  const type = res.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
    throw new Error(`${path} -> HTTP ${res.status}, not JSON (content-type: ${type})`);
  }
  return { status: res.status, freeRemaining: res.headers.get("x-pluck-free-remaining"), body: JSON.parse(text) };
}

async function probe402(path) {
  const res = await fetch(`${BASE}${path}`);
  const header = res.headers.get("payment-required") || "";
  let challenge = null;
  if (header) {
    try {
      challenge = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
    } catch {
      challenge = { raw: header.slice(0, 120) };
    }
  }
  return { status: res.status, challenge };
}

async function main() {
  const [domain = "plucklive.com", email = "hello@plucklive.com", repo = "vercel/next.js"] =
    process.argv.slice(2);

  const intel = await getJson(`/api/v1/domain-intel?domain=${encodeURIComponent(domain)}`);
  console.log("== domain-intel (free preview) ==");
  console.log(JSON.stringify(intel.body, null, 2));

  const verify = await getJson(`/api/v1/email-verify?email=${encodeURIComponent(email)}`);
  console.log("== email-verify (free preview) ==");
  console.log(JSON.stringify(verify.body, null, 2));

  const gh = await getJson(`/api/v1/github-repo?repo=${encodeURIComponent(repo)}`);
  console.log("== github-repo (free preview) ==");
  console.log(JSON.stringify(gh.body, null, 2));

  const paid = await probe402(`/api/x402/domain-intel?domain=${encodeURIComponent(domain)}`);
  console.log("== x402 paid endpoint (expect 402) ==");
  console.log("HTTP", paid.status);
  if (paid.challenge) {
    const a = paid.challenge.accepts?.[0];
    console.log("x402Version:", paid.challenge.x402Version);
    console.log("amount:", a?.amount, "network:", a?.network, "asset:", a?.asset);
    console.log("description:", paid.challenge.resource?.description);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
