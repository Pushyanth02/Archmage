"use client";
import { useState } from "react";

const button = "px-btn px-btn--ghost min-h-11 px-3 text-xs";
export function Diagnostics({ preview }: { preview: () => string }) {
  const [report, setReport] = useState("");
  function download() {
    if (!report) return;
    const a = document.createElement("a");
    const url = URL.createObjectURL(new Blob([report], { type: "application/json" }));
    a.href = url;
    a.download = "archmage-diagnostics.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <section className="space-y-2 rounded-lg border border-[#cbad7455] bg-[#071228] p-3 text-xs text-[#eadbbe]">
      <strong>Run diagnostics</strong>
      <p>Review the last 240 active frames of your latest run on this page. Nothing is uploaded.</p>
      {report ? (
        <>
          <pre aria-label="Diagnostic report" className="overflow-auto bg-black/30 p-2">{report}</pre>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={download}>Download report</button>
            <button className={button} onClick={() => setReport("")}>Dismiss preview</button>
          </div>
        </>
      ) : (
        <button className={button} onClick={() => setReport(preview())}>Preview diagnostics</button>
      )}
    </section>
  );
}
