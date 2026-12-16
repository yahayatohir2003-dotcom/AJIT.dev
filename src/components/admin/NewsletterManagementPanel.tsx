import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import type { AdminNewsletterOverview } from '../../types/reader';
import { formatArticleDate } from '../../utils/articleFormat';

interface NewsletterManagementPanelProps {
  overview: AdminNewsletterOverview | null;
  loading: boolean;
  error: string | null;
  retryingArticleId: string | null;
  onRefresh: () => void;
  onRetryNotification: (articleId: string) => void;
}

export function NewsletterManagementPanel({
  overview,
  loading,
  error,
  retryingArticleId,
  onRefresh,
  onRetryNotification,
}: NewsletterManagementPanelProps) {
  if (loading && !overview) {
    return (
      <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-12 text-sm text-ink-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
        <span>Loading reader &amp; newsletter analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-100 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-ink-primary">
              Newsletter Analytics Unavailable
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {error} — Ensure you have run{' '}
              <code className="text-gold">
                supabase/migrations/20261214_reader_newsletter.sql
              </code>{' '}
              in Supabase SQL Editor.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gold/60 bg-gold/15 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!overview) return null;

  const summaryCards = [
    {
      label: 'Registered Readers',
      value: overview.summary.total_readers,
      icon: Users,
      accent: 'gold' as const,
    },
    {
      label: 'Active Subscribers',
      value: overview.summary.active_subscribers,
      icon: Bell,
      accent: 'electric' as const,
    },
    {
      label: 'Unsubscribed',
      value: overview.summary.unsubscribed_readers,
      icon: BellOff,
      accent: 'gold' as const,
    },
    {
      label: 'Pending Verification',
      value: overview.summary.pending_verification,
      icon: Clock,
      accent: 'electric' as const,
    },
  ];

  return (
    <div className="mt-8 space-y-8">
      {/* Header + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold">
            Membership &amp; Delivery
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink-primary">
            Reader Subscriptions &amp; Notification History
          </h2>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-line bg-surface p-5"
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                  {card.label}
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-ink-primary">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                  card.accent === 'gold'
                    ? 'border-gold/35 bg-gold/10 text-gold'
                    : 'border-electric/35 bg-electric/10 text-electric'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Article Notification Delivery Log */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-navy/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4 text-gold" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-ink-primary">
              Article Notification Delivery Statistics
            </h3>
          </div>
          <span className="font-mono text-[11px] text-ink-secondary">
            {overview.delivery_runs.length} runs recorded
          </span>
        </div>

        {overview.delivery_runs.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-secondary">
            No article email notifications have been triggered yet. Publishing a new article
            automatically invokes the notification service once.
          </div>
        ) : (
          <div className="divide-y divide-line/80">
            {overview.delivery_runs.map((run) => {
              const canRetry =
                run.status === 'failed' || run.status === 'partial' || run.failed_count > 0;
              return (
                <div
                  key={run.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          run.status === 'completed'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : run.status === 'skipped'
                            ? 'border-line bg-navy text-ink-secondary'
                            : run.status === 'partial' || run.status === 'processing'
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            : 'border-red-500/40 bg-red-500/10 text-red-300'
                        }`}
                      >
                        {run.status}
                      </span>
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {formatArticleDate(run.completed_at || run.started_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate font-display text-sm font-semibold text-ink-primary">
                      {run.article_title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                      Sent: <span className="text-emerald-300">{run.sent_count}</span> · Failed:{' '}
                      <span className={run.failed_count > 0 ? 'text-red-300' : 'text-ink-secondary'}>
                        {run.failed_count}
                      </span>{' '}
                      · Recipients: {run.total_recipients}
                    </p>
                    {run.error_summary && (
                      <p className="mt-1 text-xs text-amber-200/90">{run.error_summary}</p>
                    )}
                  </div>

                  {canRetry && (
                    <button
                      type="button"
                      disabled={retryingArticleId === run.article_id}
                      onClick={() => onRetryNotification(run.article_id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gold/60 bg-gold/10 px-3.5 py-2 font-mono text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian disabled:opacity-50"
                    >
                      {retryingArticleId === run.article_id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Retry Failed</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Subscriptions (privacy-masked emails) */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-navy/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-electric" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-ink-primary">
              Recent Reader Subscriptions
            </h3>
          </div>
          <span className="font-mono text-[11px] text-ink-secondary">
            Emails masked for reader privacy
          </span>
        </div>

        {overview.recent_subscriptions.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-secondary">
            No reader subscriptions yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-navy/40 font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-5 py-3">Reader</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Verification</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 text-ink-secondary">
                {overview.recent_subscriptions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-navy/30">
                    <td className="px-5 py-3.5 font-medium text-ink-primary">
                      {sub.full_name}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px]">{sub.masked_email}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                          sub.email_verified ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {sub.email_verified && <CheckCircle2 className="h-3 w-3" />}
                        {sub.email_verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          sub.is_subscribed
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-line bg-navy text-ink-secondary'
                        }`}
                      >
                        {sub.is_subscribed ? 'Subscribed' : 'Unsubscribed'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px]">
                      {formatArticleDate(sub.subscribed_at || sub.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
