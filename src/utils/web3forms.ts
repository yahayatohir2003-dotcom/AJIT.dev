export interface Web3FormsPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  botcheck: boolean;
}

export interface Web3FormsConfig {
  endpoint: string;
  accessKey: string;
  fromName: string;
}

export interface Web3FormsApiResponse {
  success?: boolean;
  message?: string;
}

export type Web3FormsSubmitResult =
  | { ok: true; message: string }
  | { ok: false; code: 'unconfigured' | 'honeypot' | 'rejected' | 'network'; message: string };

export function isValidAccessKey(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length === 0) return false;
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) return false;
  if (trimmed.toUpperCase() === 'YOUR_ACCESS_KEY') return false;
  return true;
}

export async function submitToWeb3Forms(
  payload: Web3FormsPayload,
  config: Web3FormsConfig,
  fetchImpl: typeof fetch = fetch
): Promise<Web3FormsSubmitResult> {
  if (payload.botcheck) {
    return {
      ok: false,
      code: 'honeypot',
      message:
        'Submission blocked by spam protection. If this was a mistake, please email me directly.',
    };
  }

  if (!isValidAccessKey(config.accessKey)) {
    return {
      ok: false,
      code: 'unconfigured',
      message:
        'Direct form delivery is not yet connected to a Web3Forms access key. Your message was NOT sent—please configure VITE_WEB3FORMS_ACCESS_KEY or use the direct email button below.',
    };
  }

  try {
    const response = await fetchImpl(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: config.accessKey.trim(),
        from_name: config.fromName,
        name: payload.name.trim(),
        email: payload.email.trim(),
        replyto: payload.email.trim(),
        subject: payload.subject.trim(),
        message: payload.message.trim(),
        botcheck: false,
      }),
    });

    let data: Web3FormsApiResponse | null = null;
    try {
      data = (await response.json()) as Web3FormsApiResponse;
    } catch {
      data = null;
    }

    if (!response.ok || data?.success !== true) {
      const detail =
        typeof data?.message === 'string' && data.message.trim().length > 0
          ? data.message.trim()
          : `Web3Forms rejected the request (HTTP ${response.status}).`;
      return {
        ok: false,
        code: 'rejected',
        message: `Unable to submit your message: ${detail} Please try again or email me directly.`,
      };
    }

    return {
      ok: true,
      message:
        'Thank you! Your message has been accepted by Web3Forms. I will respond as soon as possible.',
    };
  } catch {
    return {
      ok: false,
      code: 'network',
      message:
        'Unable to send your message right now due to a network or service error. Please try again or email me directly.',
    };
  }
}
