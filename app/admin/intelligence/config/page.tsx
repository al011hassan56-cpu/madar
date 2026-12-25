import Link from "next/link";
import { AdminQuestionForm } from "@/components/diagnostic/admin-question-form";
import { redirect } from "next/navigation";
import { requireStaffWithPermission } from "@/lib/auth";
import { SEGMENT_META } from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { adminToggleQuestionAction } from "@/server/actions/diagnostic";
import { getAllDiagnosticQuestions } from "@/server/services/diagnostic.service";

export const dynamic = "force-dynamic";

export default async function AdminIntelligenceConfigPage() {
  const access = await requireStaffWithPermission("canEdit");
  if (!access.allowed) redirect("/admin");
  const [{ locale }, questions] = await Promise.all([
    getDictionary(),
    getAllDiagnosticQuestions(),
  ]);
  const isAr = locale === "ar";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "إعداد أسئلة التشخيص" : "Diagnostic Questions Configuration"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr
              ? `إجمالي الأسئلة المسجلة في قاعدة البيانات: ${questions.length}`
              : `${questions.length} configured question(s) in database`}
          </p>
        </div>
        <Link
          href="/admin/intelligence"
          className="text-xs font-semibold text-navy underline underline-offset-4"
        >
          {isAr ? "العودة للتحليلات" : "Back to Analytics"}
        </Link>
      </div>

      <AdminQuestionForm isAr={isAr} />

      <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white shadow-sm">
        <table className="w-full min-w-[780px] text-start text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-mist/40 text-muted-foreground">
              <th className="p-3 text-start font-semibold">#</th>
              <th className="p-3 text-start font-semibold">Code</th>
              <th className="p-3 text-start font-semibold">{isAr ? "الشريحة" : "Segment"}</th>
              <th className="p-3 text-start font-semibold">{isAr ? "السؤال" : "Question"}</th>
              <th className="p-3 text-center font-semibold">{isAr ? "النوع" : "Type"}</th>
              <th className="p-3 text-center font-semibold">{isAr ? "الخيارات" : "Options"}</th>
              <th className="p-3 text-end font-semibold">{isAr ? "الحالة" : "Status"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {questions.map((q) => (
              <tr key={q.id}>
                <td className="p-3 font-medium">{q.orderIndex}</td>
                <td className="p-3 font-mono text-[11px]">{q.code}</td>
                <td className="p-3">
                  {q.segment
                    ? isAr
                      ? SEGMENT_META[q.segment].labelAr
                      : SEGMENT_META[q.segment].labelEn
                    : isAr
                      ? "مشترك (Q1)"
                      : "Shared (Q1)"}
                </td>
                <td className="p-3 font-medium text-navy">
                  {isAr ? q.titleAr : q.titleEn}
                </td>
                <td className="p-3 text-center">{q.inputType}</td>
                <td className="p-3 text-center">{q.options.length}</td>
                <td className="p-3 text-end">
                  <form
                    action={adminToggleQuestionAction.bind(null, q.id, !q.isActive)}
                  >
                    <button
                      type="submit"
                      className={
                        q.isActive
                          ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                          : "rounded-full bg-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700"
                      }
                    >
                      {q.isActive
                        ? isAr
                          ? "مفعّل"
                          : "Active"
                        : isAr
                          ? "موقوف"
                          : "Paused"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
