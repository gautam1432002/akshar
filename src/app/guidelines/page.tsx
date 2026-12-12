import Link from "next/link";
import { BRAND } from "@/config/brand";

export default function ContentGuidelinesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">
        Community Charter
      </p>
      <h1 className="mt-2 font-serif text-4xl font-medium text-ink">
        {BRAND.name} Content &amp; Originality Guidelines
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        {BRAND.name} ({BRAND.hindiName}) exists to protect thoughtful, slow,
        original writing in English, Hindi, and bilingual voices.
      </p>

      <div className="mt-8 space-y-8 rounded-2xl border border-border-warm bg-paper-elevated p-6 sm:p-8">
        <section>
          <h2 className="font-serif text-2xl font-medium text-ink">
            1. Originality &amp; Plagiarism Policy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Publish only works you have written yourself, or properly attributed
            public-domain classical couplets with clear attribution. Copying
            another writer&apos;s blog, story, or shayari without permission
            triggers an editorial plagiarism flag and may lead to suspension
            and forfeiture of creator-pool earnings.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-medium text-ink">
            2. Dignity &amp; Safe Discourse
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Literary critique is welcome; harassment, hate speech, doxxing, or
            targeted abuse is not. Every post includes a Report control reviewed
            by community stewards.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-medium text-ink">
            3. Transparent Monetisation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Artificially inflating quality reads via bots or automated scripts
            violates platform rules. Genuine reading time and scroll engagement
            determine creator revenue pool distribution alongside direct reader
            tips via Razorpay.
          </p>
        </section>

        <div className="border-t border-border-warm pt-4 text-xs text-ink-muted">
          Questions or appeals? Contact{" "}
          <span className="font-medium text-ink">{BRAND.supportEmail}</span> or{" "}
          <Link href="/" className="text-accent underline">
            return to the feed
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
