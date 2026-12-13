"use client";

import { useActionState } from "react";
import { uploadPhotos } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { SubmitButton, TextField } from "@/components/forms/Fields";

export function PhotoUpload() {
  const [state, action] = useActionState(uploadPhotos, { status: "idle", version: 0 } as FormState);
  return (
    <form key={state.version} action={action} className="space-y-5">
      {state.message && (
        <div role={state.status === "error" ? "alert" : "status"} className={`border-l-2 px-4 py-3 ${state.status === "error" ? "border-danger bg-danger/5 text-danger" : "border-sage bg-sage/10 text-sage-deep"}`}>
          {state.message}
        </div>
      )}
      <div>
        <label htmlFor="photos" className="field-label">Photos</label>
        <input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple required
          className="block w-full text-sm text-navy file:mr-4 file:min-h-11 file:cursor-pointer file:border file:border-navy file:bg-paper file:px-4 file:text-[0.75rem] file:font-semibold file:tracking-[0.16em] file:text-navy file:uppercase hover:file:bg-navy hover:file:text-cream" />
        <p className="field-hint">JPG, PNG or WebP, up to 10 MB each, up to 12 at a time. (iPhone tip: if a photo is in HEIC format, share it as “Most Compatible” or take a screenshot.)</p>
      </div>
      <TextField name="alt" label="Describe the photo(s)" required error={state.errors?.alt} hint='For people using screen readers, e.g. "Four friends laughing around a Mahjong table".' />
      <TextField name="caption" label="Caption" hint="Shown when someone opens the photo." />
      <SubmitButton pendingText="Uploading…">Add to gallery</SubmitButton>
    </form>
  );
}
