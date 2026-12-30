import { Compass, Loader2, Send, SearchX } from 'lucide-react';
import Link from 'next/link';
import { Button } from './Button';

interface StateFeedbackProps {
  title: string;
  body: string;
}

export function LoadingState({ title, body }: StateFeedbackProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-3xl bg-[#F5F5F3] px-8 py-14 text-center"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
        <Loader2 className="h-5 w-5 animate-spin text-[#111110]" />
      </div>
      <p className="text-xl font-semibold tracking-tight text-[#111110]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5E5D58]">{body}</p>
    </div>
  );
}

interface ErrorStateProps extends StateFeedbackProps {
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, body, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-[#F5D0C5] bg-[#FFF7F5] px-8 py-12 text-center"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#C2410C]/10">
        <Send className="h-5 w-5 text-[#C2410C] safarnama-plane-float motion-reduce:animate-none" />
      </div>
      <p className="text-xl font-semibold tracking-tight text-[#111110]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5E5D58]">{body}</p>
      {retryLabel && onRetry ? (
        <div className="mt-6">
          <Button variant="primary" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, body }: StateFeedbackProps) {
  return (
    <div className="rounded-3xl bg-[#F5F5F3] px-8 py-14 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
        <Compass className="h-5 w-5 text-[#C2410C] safarnama-compass-sway motion-reduce:animate-none" />
      </div>
      <p className="text-xl font-semibold tracking-tight text-[#111110]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5E5D58]">{body}</p>
    </div>
  );
}

interface NotFoundStateProps extends StateFeedbackProps {
  actionLabel: string;
  href: string;
}

export function NotFoundState({ title, body, actionLabel, href }: NotFoundStateProps) {
  return (
    <div className="rounded-3xl bg-[#F5F5F3] px-8 py-16 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
        <SearchX className="h-6 w-6 text-[#C2410C]" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-[#111110]">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#5E5D58]">{body}</p>
      <div className="mt-7">
        <Link
          href={href}
          className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#111110] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2a2a28]"
        >
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
