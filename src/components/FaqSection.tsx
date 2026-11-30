import { FiChevronDown } from "react-icons/fi";
import type { FaqItem } from "@/lib/faq";
import { Price } from "@/components/CurrencyProvider";

/** Answer text, with any price shown in the visitor's selected currency. */
function Answer({ faq }: { faq: FaqItem }) {
  const { price } = faq;
  if (!price || !faq.answer.includes(price.text)) return <>{faq.answer}</>;
  const [before, ...rest] = faq.answer.split(price.text);
  return (
    <>
      {before}
      <Price amount={price.amount} currency={price.currency} label={price.label} prefix={price.prefix} />
      {rest.join(price.text)}
    </>
  );
}

/**
 * Server-rendered FAQ accordion. Uses <details> so every answer is in the HTML
 * (required for FAQ structured data and readable by crawlers) without any JavaScript.
 */
export default function FaqSection({ faqs, title = "Frequently Asked Questions" }: { faqs: FaqItem[]; title?: string }) {
  if (faqs.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="font-display text-xl font-bold text-gray-900 mb-4">
        {title}
      </h2>
      <div className="space-y-3">
        {faqs.map((faq, i) => (
          <details
            key={faq.question}
            open={i === 0}
            className="group bg-white rounded-2xl border border-gray-100 shadow-sm open:border-accent-200 transition-colors"
          >
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
              <h3 className="text-base">{faq.question}</h3>
              <FiChevronDown className="w-5 h-5 text-accent-500 flex-shrink-0 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5 -mt-1 text-gray-600 leading-relaxed"><Answer faq={faq} /></p>
          </details>
        ))}
      </div>
    </section>
  );
}
