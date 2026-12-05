import { createClient } from "npm:@supabase/supabase-js@2.102.0";
import webPush from "npm:web-push@3.6.7";
import { dueReminders, isPushEndpoint } from "./schedule.js";

const env = (key) => Deno.env.get(key) || "";
const publicKey = env("AURA_VAPID_PUBLIC_KEY");
const privateKey = env("AURA_VAPID_PRIVATE_KEY");
const subject = env("AURA_VAPID_SUBJECT");
const cronToken = env("AURA_PUSH_CRON_TOKEN");
const pageSize = 100;
const pushTitles = {
  task: "AURA · Напоминание о задаче",
  sub: "AURA · Напоминание о подписке",
  habits_evening: "AURA · Вечерняя отметка привычек",
  morning: "AURA · План на сегодня",
  midday: "AURA · Дневное напоминание",
  streak_rescue: "AURA · Напоминание об огоньке",
};

async function processDevice(admin, device, payload, now) {
  if (!isPushEndpoint(device.endpoint)) {
    await admin.from("aura_push_devices").delete().eq("id", device.id);
    return 0;
  }
  let sent = 0;
  for (const reminder of dueReminders(payload, device.timezone, now)) {
    const claimId = crypto.randomUUID();
    const { data: claimed, error: claimError } = await admin.rpc("aura_claim_push", {
      p_device: device.id, p_key: reminder.key, p_claim: claimId,
    });
    if (claimError || !claimed) continue;
    try {
      await webPush.sendNotification({
        endpoint: device.endpoint,
        keys: { p256dh: device.p256dh, auth: device.auth_key },
      }, JSON.stringify({
        title: pushTitles[reminder.kind],
        body: "Откройте Aura, чтобы посмотреть детали.",
        tag: reminder.key,
      }), {
        vapidDetails: { subject, publicKey, privateKey },
        TTL: reminder.kind === "task" ? 600 : 3600,
        urgency: reminder.kind === "task" ? "high" : "normal",
        timeout: 5000,
      });
    } catch (error) {
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await admin.from("aura_push_devices").delete().eq("id", device.id);
        break;
      }
      console.warn("Push provider rejected delivery", { status: error?.statusCode || 0 });
      continue;
    }
    const { error: markError } = await admin.from("aura_push_deliveries").update({ sent_at: new Date().toISOString() })
      .eq("device_id", device.id).eq("reminder_key", reminder.key).eq("claim_id", claimId);
    if (markError) console.error("Could not record completed push delivery", { code: markError.code });
    sent++;
  }
  return sent;
}

Deno.serve(async (request) => {
  const configured = Boolean(publicKey && privateKey && subject && cronToken);
  if (request.method === "GET") {
    return Response.json(configured ? { publicKey } : { publicKey: null }, {
      status: configured ? 200 : 503,
      headers: { "Access-Control-Allow-Origin": "https://getaura.site", "Cache-Control": "no-store" },
    });
  }
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (!cronToken || request.headers.get("x-aura-cron-token") !== cronToken) return new Response(null, { status: 401 });
  const projectUrl = env("SUPABASE_URL");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!configured || !projectUrl || !serviceKey) return new Response(null, { status: 503 });

  const admin = createClient(projectUrl, serviceKey, { auth: { persistSession: false } });
  const now = new Date();
  let after = "";
  let sent = 0;
  try {
    for (;;) {
      let query = admin.from("aura_push_devices").select("id,user_id,endpoint,p256dh,auth_key,timezone")
        .order("id").limit(pageSize);
      if (after) query = query.gt("id", after);
      const { data: devices, error } = await query;
      if (error) throw error;
      if (!devices.length) break;
      const users = [...new Set(devices.map(device => device.user_id))];
      const { data: rows, error: plannerError } = await admin.from("user_planner_data")
        .select("user_id,payload").in("user_id", users);
      if (plannerError) throw plannerError;
      const byUser = new Map(rows.map(row => [row.user_id, row.payload]));
      for (let offset = 0; offset < devices.length; offset += 10) {
        const batch = await Promise.allSettled(devices.slice(offset, offset + 10)
          .map(device => processDevice(admin, device, byUser.get(device.user_id), now)));
        for (const result of batch) {
          if (result.status === "fulfilled") sent += result.value;
          else console.error("Push device processing failed");
        }
      }
      after = devices.at(-1).id;
      if (devices.length < pageSize) break;
    }
    await admin.from("aura_push_deliveries").delete().lt("claimed_at", new Date(now.getTime() - 35 * 86400_000).toISOString());
    return Response.json({ sent });
  } catch (error) {
    console.error("Push dispatch failed", { code: error?.code || "unknown" });
    return new Response(null, { status: 500 });
  }
});
