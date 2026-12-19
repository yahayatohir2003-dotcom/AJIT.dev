export interface ReaderProfile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface NewsletterSubscription {
  id: string;
  user_id: string;
  email: string;
  is_subscribed: boolean;
  consent_given: boolean;
  consent_given_at: string | null;
  email_verified: boolean;
  subscribed_at: string | null;
  unsubscribed_at: string | null;
  unsubscribe_token: string;
  created_at: string;
  updated_at: string;
}

export interface ReaderAccountData {
  userId: string;
  email: string;
  emailVerified: boolean;
  profile: ReaderProfile;
  subscription: NewsletterSubscription;
}

export interface ReaderIncompleteProfileData {
  userId: string;
  email: string;
  emailVerified: boolean;
  suggestedName: string;
  hasProfile: boolean;
  hasSubscription: boolean;
}

export type ReaderSessionState =
  | { status: 'signed_out' }
  | { status: 'incomplete_profile'; user: ReaderIncompleteProfileData }
  | { status: 'ready'; account: ReaderAccountData };

export type NotificationRunStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'skipped';

export interface ArticleNotificationRun {
  id: string;
  article_id: string;
  article_title: string;
  article_slug: string;
  status: NotificationRunStatus;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  error_summary: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface RecentSubscriptionSummary {
  id: string;
  full_name: string;
  masked_email: string;
  is_subscribed: boolean;
  email_verified: boolean;
  subscribed_at: string | null;
  unsubscribed_at: string | null;
  created_at: string;
}

export interface AdminNewsletterOverview {
  summary: {
    total_readers: number;
    active_subscribers: number;
    unsubscribed_readers: number;
    pending_verification: number;
  };
  recent_subscriptions: RecentSubscriptionSummary[];
  delivery_runs: ArticleNotificationRun[];
}

export interface TriggerNotificationResponse {
  ok: boolean;
  configured?: boolean;
  alreadyNotified?: boolean;
  status?: NotificationRunStatus;
  totalRecipients?: number;
  sentCount?: number;
  failedCount?: number;
  message: string;
}
