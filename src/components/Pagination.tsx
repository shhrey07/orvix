import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function Pagination({
  pathname,
  params,
  page,
  hasNext,
}: {
  pathname: string;
  params: Record<string, string | undefined>;
  page: number;
  hasNext?: boolean;
}) {
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v && k !== "page") q.set(k, v);
    }
    q.set("page", String(p));
    return `${pathname}?${q.toString()}`;
  };

  if (page <= 1 && !hasNext) return null;

  return (
    <div className="mt-10 flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn-secondary inline-flex items-center gap-2 !py-2.5 !px-5 text-xs">
          <ArrowLeft size={14} /> Previous
        </Link>
      ) : (
        <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-[#5d7597]">
          <ArrowLeft size={14} /> Previous
        </span>
      )}
      <span className="px-4 text-xs font-semibold text-[#9fb2cf]">Page {page}</span>
      {hasNext ? (
        <Link href={href(page + 1)} className="btn-primary inline-flex items-center gap-2 !py-2.5 !px-5 text-xs">
          Next <ArrowRight size={14} />
        </Link>
      ) : (
        <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-[#5d7597]">
          Next <ArrowRight size={14} />
        </span>
      )}
    </div>
  );
}
