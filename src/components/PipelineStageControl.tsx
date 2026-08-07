"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PipelineStageControl({
  leadId,
  stage,
  dealValue,
  closingDate,
  stages,
}: {
  leadId: string;
  stage: string;
  dealValue: number | null;
  closingDate: string;
  stages: string[];
}) {
  const router = useRouter();
  const [localStage, setLocalStage] = useState(stage);
  const [localValue, setLocalValue] = useState(dealValue?.toString() ?? "");
  const [localDate, setLocalDate] = useState(closingDate);
  const [saving, setSaving] = useState(false);

  async function save(patch: Record<string, unknown>) {
    setSaving(true);
    await fetch(`/api/pipeline/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="col-span-2">
        <label className="label">Stage</label>
        <select
          className="input"
          value={localStage}
          onChange={(e) => {
            setLocalStage(e.target.value);
            save({ stage: e.target.value });
          }}
          disabled={saving}
        >
          {stages.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ")}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Deal Value</label>
        <input
          type="number"
          className="input"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={() => save({ dealValue: localValue ? Number(localValue) : null })}
        />
      </div>
      <div>
        <label className="label">Closing Date</label>
        <input
          type="date"
          className="input"
          value={localDate}
          onChange={(e) => setLocalDate(e.target.value)}
          onBlur={() => save({ closingDate: localDate || null })}
        />
      </div>
    </div>
  );
}
