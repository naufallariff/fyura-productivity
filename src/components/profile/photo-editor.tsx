"use client";
import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera } from "lucide-react";
import { prepareProfilePhoto } from "@/client/profile-photo";
import { requestJson } from "@/client/http";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Avatar } from "./avatar";
export function PhotoEditor({ name, version }: { name: string; version?: string | null }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [prepared, setPrepared] = useState<Awaited<ReturnType<typeof prepareProfilePhoto>> | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function select(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    setPrepared(null);
    try {
      setPrepared(await prepareProfilePhoto(selected));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to prepare this image.");
    } finally {
      lock.current = false;
      setBusy(false);
      event.target.value = "";
    }
  }
  async function save(remove = false) {
    if (lock.current || (!remove && !prepared)) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson("/api/v1/me/photo", {
        method: remove ? "DELETE" : "PUT",
        ...(remove ? {} : { body: prepared!.blob, headers: { "Content-Type": "image/webp" } }),
      });
      setPrepared(null);
      setMessage(remove ? "Profile photo removed." : "Profile photo saved.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save photo.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Panel title="Profile photo" subtitle="A small image. A familiar face." icon={Camera}>
      <div className="photo-editor">
        {prepared ? (
          <span className="avatar">
            <Image
              unoptimized
              src={prepared.preview}
              width={96}
              height={96}
              alt="New profile photo preview"
            />
          </span>
        ) : (
          <Avatar name={name} version={version} />
        )}
        <div>
          <p className="field-hint">
            JPEG, PNG or WebP, up to 10 MiB. Center-cropped and compressed to a small avatar.
            Originals are never uploaded.
          </p>
          {prepared && (
            <p className="field-hint">
              {Math.ceil(prepared.originalSize / 1024)} KiB → {Math.ceil(prepared.blob.size / 1024)}{" "}
              KiB prepared · 256 × 256
            </p>
          )}
          <input
            className="sr-only"
            ref={file}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose profile photo"
            disabled={busy}
            onChange={(event) => void select(event)}
          />
          <div className="button-row">
            <Button variant="secondary" disabled={busy} onClick={() => file.current?.click()}>
              Choose photo
            </Button>
            {prepared && (
              <>
                <Button disabled={busy} onClick={() => void save()}>
                  {busy ? "Saving…" : "Save photo"}
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setPrepared(null)}>
                  Cancel
                </Button>
              </>
            )}
            {version && !prepared && (
              <Button variant="ghost" disabled={busy} onClick={() => void save(true)}>
                Remove photo
              </Button>
            )}
          </div>
        </div>
      </div>
      {busy && (
        <p role="status" className="field-hint">
          Preparing or saving your photo…
        </p>
      )}
      {message && (
        <p role="status" className="save-message is-success">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </Panel>
  );
}
