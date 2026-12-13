"use client";

import { useActionState } from "react";
import { saveContent } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { FormAlert, SubmitButton, TextArea, TextField } from "@/components/forms/Fields";

type Field = { key: string; label: string; help: string; multiline?: boolean };

export function ContentForm({ fields, values }: { fields: Field[]; values: Record<string, string> }) {
  const [state, action] = useActionState(saveContent, { status: "idle", version: 0 } as FormState);
  const v = { ...values, ...((state.values as Record<string, string>) ?? {}) };
  return (
    <form key={state.version} action={action} className="space-y-6 border border-champagne/70 bg-paper p-5 sm:p-7">
      {state.status === "success" && <div role="status" className="border-l-2 border-sage bg-sage/10 px-4 py-3 text-sage-deep">{state.message}</div>}
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      {fields.map((f) =>
        f.multiline ? (
          <TextArea key={f.key} name={f.key} label={f.label} hint={f.help} rows={f.key === "storyBody" ? 8 : 3} defaultValue={v[f.key]} error={state.errors?.[f.key]} />
        ) : (
          <TextField key={f.key} name={f.key} label={f.label} hint={f.help} defaultValue={v[f.key]} error={state.errors?.[f.key]} />
        ),
      )}
      <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}
