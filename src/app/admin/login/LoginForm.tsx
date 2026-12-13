"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { FormAlert, SubmitButton, TextField } from "@/components/forms/Fields";

export function LoginForm() {
  const [state, action] = useActionState(login, { status: "idle", version: 0 } as FormState);
  return (
    <form key={state.version} action={action} className="space-y-5">
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <TextField name="email" label="Email" type="email" required autoComplete="username" defaultValue={state.values?.email as string} />
      <TextField name="password" label="Password" type="password" required autoComplete="current-password" />
      <SubmitButton pendingText="Signing in…" className="btn btn-primary w-full">Sign in</SubmitButton>
    </form>
  );
}
