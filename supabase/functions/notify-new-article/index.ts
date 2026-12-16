// Supabase Edge Function: notify-new-article
// Sends branded HTML + plain-text email announcements via Resend to active,
// verified newsletter subscribers when an administrator publishes an article.
//
// Required Supabase Edge Function Secrets (set via `supabase secrets set` or Dashboard):
//   SUPABASE_URL               (automatically provided by Supabase)
//   SUPABASE_SERVICE_ROLE_KEY  (automatically provided by Supabase — NEVER put in frontend)
//   RESEND_API_KEY             (from https://resend.com/api-keys)
//   NEWSLETTER_FROM_EMAIL      (e.g. "AJIT.dev Insights <insights@yourdomain.com>")
//   SITE_URL                   (e.g. "https://your-site.vercel.app")

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const BATCH_SIZE = 10;
const MAX_ATTEMPTS = 3;

interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  featured_image_url: string | null;
  status: string;
  author_name: string | null;
}

interface SubscriberRow {
  id: string;
  user_id: string;
  email: string;
  unsubscribe_token: string;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailTemplates(params: {
  article: ArticleRow;
  articleUrl: string;
  unsubscribeUrl: string;
  siteUrl: string;
}): { subject: string; html: string; text: string } {
  const { article, articleUrl, unsubscribeUrl, siteUrl } = params;
  const safeTitle = escapeHtml(article.title);
  const safeExcerpt = escapeHtml(article.excerpt || 'Read the latest technical article on AJIT.dev.');
  const safeCategory = escapeHtml(article.category || 'Insights');
  const safeAuthor = escapeHtml(article.author_name || 'Muhammad Tohir');
  const safeUrl = escapeHtml(articleUrl);
  const safeUnsub = escapeHtml(unsubscribeUrl);
  const safeSiteUrl = escapeHtml(siteUrl);

  const imageBlock = article.featured_image_url
    ? `<tr>
        <td style="padding: 0 28px 20px 28px;">
          <a href="${safeUrl}" style="display:block;text-decoration:none;">
            <img
              src="${escapeHtml(article.featured_image_url)}"
              alt="${safeTitle}"
              width="544"
              style="display:block;width:100%;max-width:544px;height:auto;border-radius:12px;border:1px solid #283243;"
            />
          </a>
        </td>
      </tr>`
    : '';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#080B12;color:#E8EAF0;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#080B12;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#151D2B;border:1px solid #283243;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 28px;background-color:#101827;border-bottom:1px solid #283243;">
                <a href="${safeSiteUrl}" style="text-decoration:none;font-size:18px;font-weight:700;color:#E8EAF0;letter-spacing:0.04em;">
                  AJIT<span style="color:#C49A54;">.dev</span>
                </a>
                <span style="float:right;font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.14em;color:#C49A54;padding-top:4px;">
                  New Insight
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 16px 28px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:6px;border:1px solid rgba(196,154,84,0.45);background-color:rgba(196,154,84,0.12);color:#C49A54;font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.12em;">
                  ${safeCategory}
                </span>
                <h1 style="margin:16px 0 12px 0;font-size:24px;line-height:1.3;font-weight:700;color:#E8EAF0;">
                  ${safeTitle}
                </h1>
                <p style="margin:0;font-size:15px;line-height:1.65;color:#929BAA;">
                  ${safeExcerpt}
                </p>
              </td>
            </tr>
            ${imageBlock}
            <tr>
              <td style="padding:8px 28px 28px 28px;">
                <a
                  href="${safeUrl}"
                  style="display:inline-block;padding:13px 24px;border-radius:10px;background-color:#C49A54;color:#080B12;font-size:14px;font-weight:700;text-decoration:none;"
                >
                  Read Article &rarr;
                </a>
                <p style="margin:20px 0 0 0;font-size:12px;color:#929BAA;">
                  Written by <strong style="color:#E8EAF0;">${safeAuthor}</strong> · AJIT.dev Insights
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background-color:#101827;border-top:1px solid #283243;font-size:12px;line-height:1.6;color:#929BAA;">
                You are receiving this email because you subscribed to AJIT.dev Insights.<br />
                <a href="${safeUnsub}" style="color:#C49A54;text-decoration:underline;">Unsubscribe in one click</a>
                &nbsp;·&nbsp;
                <a href="${safeSiteUrl}/reader/account" style="color:#929BAA;text-decoration:underline;">Manage Preferences</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `AJIT.dev Insights — New Article (${article.category || 'Insights'})`,
    '',
    article.title,
    '',
    article.excerpt || '',
    '',
    `Read the full article: ${articleUrl}`,
    `Author: ${article.author_name || 'Muhammad Tohir'}`,
    '',
    '---',
    'You received this email because you subscribed to AJIT.dev Insights.',
    `Unsubscribe: ${unsubscribeUrl}`,
    `Manage preferences: ${siteUrl}/reader/account`,
  ].join('\n');

  return {
    subject: `New Insight: ${article.title}`,
    html,
    text,
  };
}

async function sendViaResendWithRetry(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}): Promise<{ ok: boolean; messageId?: string; attempts: number; error?: string }> {
  let attempts = 0;
  let lastError = 'Unknown delivery error';

  while (attempts < MAX_ATTEMPTS) {
    attempts += 1;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: params.from,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
          headers: {
            'List-Unsubscribe': `<${params.unsubscribeUrl}>`,
          },
        }),
      });

      const body = await response.json().catch(() => ({}));

      if (response.ok) {
        return {
          ok: true,
          messageId: typeof body?.id === 'string' ? body.id : undefined,
          attempts,
        };
      }

      const providerMsg =
        typeof body?.message === 'string'
          ? body.message
          : `Provider returned HTTP ${response.status}`;
      lastError = providerMsg;

      // Retry only on transient rate limit (429) or 5xx errors
      if (response.status === 429 || response.status >= 500) {
        if (attempts < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempts - 1)));
          continue;
        }
      }
      break;
    } catch {
      lastError = 'Network failure contacting email provider';
      if (attempts < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempts - 1)));
      }
    }
  }

  return { ok: false, attempts, error: lastError };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const resendApiKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim();
  const fromEmail = (Deno.env.get('NEWSLETTER_FROM_EMAIL') ?? '').trim();
  const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://ajit.dev').replace(/\/+$/, '');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, configured: false, message: 'Server Supabase secrets are missing.' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return jsonResponse({ ok: false, message: 'Missing authorization token.' }, 401);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Verify caller is an authenticated administrator in public.admin_users
  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !user) {
    return jsonResponse({ ok: false, message: 'Invalid or expired session.' }, 401);
  }

  const { data: adminRecord } = await supabaseAdmin
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (!adminRecord) {
    return jsonResponse(
      { ok: false, message: 'Forbidden: administrator authorization required.' },
      403
    );
  }

  // 2. Parse request body
  let articleId = '';
  let retryFailedOnly = false;
  try {
    const body = await req.json();
    articleId = typeof body?.articleId === 'string' ? body.articleId.trim() : '';
    retryFailedOnly = Boolean(body?.retryFailedOnly);
  } catch {
    return jsonResponse({ ok: false, message: 'Invalid JSON request body.' }, 400);
  }

  if (!articleId) {
    return jsonResponse({ ok: false, message: 'articleId is required.' }, 400);
  }

  // 3. Load published article
  const { data: articleData, error: articleError } = await supabaseAdmin
    .from('articles')
    .select('id, title, slug, excerpt, category, featured_image_url, status, author_name')
    .eq('id', articleId)
    .maybeSingle();

  if (articleError || !articleData) {
    return jsonResponse({ ok: false, message: 'Article not found.' }, 404);
  }

  const article = articleData as ArticleRow;
  if (article.status !== 'published') {
    return jsonResponse({
      ok: false,
      status: 'skipped',
      message: 'Notifications are only sent for published articles, never drafts.',
    });
  }

  // 4. Check existing notification run for duplicate prevention
  const { data: existingRun } = await supabaseAdmin
    .from('article_notification_runs')
    .select('*')
    .eq('article_id', article.id)
    .maybeSingle();

  if (existingRun) {
    if (existingRun.status === 'processing') {
      return jsonResponse({
        ok: true,
        alreadyNotified: true,
        status: 'processing',
        message: 'Notification delivery for this article is already in progress.',
      });
    }
    if (existingRun.status === 'completed' || (!retryFailedOnly && existingRun.status === 'skipped')) {
      return jsonResponse({
        ok: true,
        alreadyNotified: true,
        status: existingRun.status,
        sentCount: existingRun.sent_count,
        totalRecipients: existingRun.total_recipients,
        message: 'Subscribers were already notified for this article. No duplicate emails were sent.',
      });
    }
  }

  // 5. Create or re-open run row
  let runId: string;
  if (existingRun) {
    runId = existingRun.id;
    await supabaseAdmin
      .from('article_notification_runs')
      .update({
        status: 'processing',
        error_summary: null,
        started_at: new Date().toISOString(),
        completed_at: null,
      })
      .eq('id', runId);
  } else {
    const { data: insertedRun, error: runInsertErr } = await supabaseAdmin
      .from('article_notification_runs')
      .insert({
        article_id: article.id,
        status: 'processing',
        triggered_by: user.id,
      })
      .select('id')
      .single();

    if (runInsertErr || !insertedRun) {
      return jsonResponse({
        ok: true,
        alreadyNotified: true,
        message: 'A notification run for this article already exists.',
      });
    }
    runId = insertedRun.id;
  }

  // 6. Verify Resend secrets (honest failure if unconfigured)
  if (!resendApiKey || !fromEmail) {
    const msg =
      'Resend secrets (RESEND_API_KEY and NEWSLETTER_FROM_EMAIL) are not configured in Supabase Edge Function secrets. No subscriber emails were sent.';
    await supabaseAdmin
      .from('article_notification_runs')
      .update({
        status: 'failed',
        error_summary: msg,
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    return jsonResponse({
      ok: false,
      configured: false,
      status: 'failed',
      message: msg,
    });
  }

  // 7. Fetch active, verified subscribers ONLY
  const { data: subscribersData, error: subsError } = await supabaseAdmin
    .from('newsletter_subscriptions')
    .select('id, user_id, email, unsubscribe_token')
    .eq('is_subscribed', true)
    .eq('email_verified', true);

  if (subsError) {
    const msg = 'Failed to query verified newsletter subscribers.';
    await supabaseAdmin
      .from('article_notification_runs')
      .update({
        status: 'failed',
        error_summary: msg,
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    return jsonResponse({ ok: false, status: 'failed', message: msg });
  }

  const subscribers = (subscribersData ?? []) as SubscriberRow[];

  if (subscribers.length === 0) {
    await supabaseAdmin
      .from('article_notification_runs')
      .update({
        status: 'skipped',
        total_recipients: 0,
        sent_count: 0,
        failed_count: 0,
        error_summary: 'No verified active subscribers at publish time.',
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    return jsonResponse({
      ok: true,
      configured: true,
      status: 'skipped',
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      message: 'Article published. There are currently 0 active verified subscribers to notify.',
    });
  }

  // 8. Ensure delivery rows exist (UNIQUE(article_id, subscription_id) prevents duplicates)
  await supabaseAdmin.from('article_notification_deliveries').upsert(
    subscribers.map((sub) => ({
      run_id: runId,
      article_id: article.id,
      subscription_id: sub.id,
      status: 'pending',
    })),
    { onConflict: 'article_id,subscription_id', ignoreDuplicates: true }
  );

  // Fetch only deliveries that have NOT been sent yet
  const { data: unsentDeliveries } = await supabaseAdmin
    .from('article_notification_deliveries')
    .select('id, subscription_id, status')
    .eq('article_id', article.id)
    .in('status', ['pending', 'failed']);

  const subMap = new Map(subscribers.map((s) => [s.id, s]));
  const queue = (unsentDeliveries ?? [])
    .map((d) => ({ deliveryId: d.id as string, sub: subMap.get(d.subscription_id as string) }))
    .filter((item): item is { deliveryId: string; sub: SubscriberRow } => Boolean(item.sub));

  const articleUrl = `${siteUrl}/insights/${encodeURIComponent(article.slug)}`;
  let batchSent = 0;
  let batchFailed = 0;
  let lastSanitizedError: string | null = null;

  // 9. Process in safe batches
  for (let i = 0; i < queue.length; i += BATCH_SIZE) {
    const batch = queue.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ({ deliveryId, sub }) => {
        const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(
          sub.unsubscribe_token
        )}`;
        const emailContent = buildEmailTemplates({
          article,
          articleUrl,
          unsubscribeUrl,
          siteUrl,
        });

        const deliveryResult = await sendViaResendWithRetry({
          apiKey: resendApiKey,
          from: fromEmail,
          to: sub.email,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
          unsubscribeUrl,
        });

        if (deliveryResult.ok) {
          batchSent += 1;
          await supabaseAdmin
            .from('article_notification_deliveries')
            .update({
              status: 'sent',
              provider_message_id: deliveryResult.messageId ?? null,
              attempts: deliveryResult.attempts,
              last_error: null,
              sent_at: new Date().toISOString(),
            })
            .eq('id', deliveryId);
        } else {
          batchFailed += 1;
          lastSanitizedError = deliveryResult.error ?? 'Delivery failed';
          await supabaseAdmin
            .from('article_notification_deliveries')
            .update({
              status: 'failed',
              attempts: deliveryResult.attempts,
              last_error: lastSanitizedError,
            })
            .eq('id', deliveryId);
        }
      })
    );
  }

  // Re-aggregate canonical totals across all deliveries for this article
  const { data: allDeliveries } = await supabaseAdmin
    .from('article_notification_deliveries')
    .select('status')
    .eq('article_id', article.id);

  const totalRecipients = (allDeliveries ?? []).length;
  const totalSent = (allDeliveries ?? []).filter((d) => d.status === 'sent').length;
  const totalFailed = (allDeliveries ?? []).filter((d) => d.status === 'failed').length;

  const finalStatus =
    totalFailed === 0
      ? 'completed'
      : totalSent > 0
      ? 'partial'
      : 'failed';

  await supabaseAdmin
    .from('article_notification_runs')
    .update({
      status: finalStatus,
      total_recipients: totalRecipients,
      sent_count: totalSent,
      failed_count: totalFailed,
      error_summary: totalFailed > 0 ? lastSanitizedError : null,
      completed_at: new Date().toISOString(),
    })
    .eq('id', runId);

  console.info(
    `[notify-new-article] article=${article.id} status=${finalStatus} sent=${totalSent} failed=${totalFailed} batchSent=${batchSent} batchFailed=${batchFailed}`
  );

  return jsonResponse({
    ok: finalStatus === 'completed' || finalStatus === 'partial',
    configured: true,
    status: finalStatus,
    totalRecipients,
    sentCount: totalSent,
    failedCount: totalFailed,
    message:
      finalStatus === 'completed'
        ? `Sent new article notification to ${totalSent} verified ${
            totalSent === 1 ? 'subscriber' : 'subscribers'
          }.`
        : finalStatus === 'partial'
        ? `Sent to ${totalSent} of ${totalRecipients} subscribers (${totalFailed} failed — you can retry failed deliveries from the Newsletter tab).`
        : `Email delivery failed for all ${totalFailed} recipients (${lastSanitizedError || 'provider error'}).`,
  });
});
