"use client";
import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, Check } from "lucide-react";
import { prepareProfilePhoto } from "@/client/profile-photo";
import { requestJson } from "@/client/http";
import { Button } from "@/components/ui/button";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { Avatar } from "./avatar";

export function PhotoEditor({
  name,
  email,
  version,
}: {
  name: string | null;
  email: string;
  version?: string | null;
}) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [prepared, setPrepared] = useState<Awaited<ReturnType<typeof prepareProfilePhoto>> | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const displayName = name || "Your workspace";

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
    <section className="identity-card identity-card--lime" aria-label="Account identity and photo">
      <HeroOrbits variant="profile" />
      <div className="identity-avatar-wrap">
        {prepared ? (
          <span className="avatar">
            <Image
              unoptimized
              src={prepared.preview}
              width={128}
              height={128}
              alt="New profile photo preview"
            />
          </span>
        ) : (
          <Avatar name={name || email} version={version} />
        )}
      </div>

      <div className="identity-copy">
        <span className="identity-badge">
          <Check size={13} aria-hidden="true" />
          Personal account
        </span>
        <h2>{displayName}</h2>
        <p className="identity-email">{email}</p>
        <p className="identity-hint">
          JPEG, PNG or WebP up to 10 MiB. Center-cropped to 256×256 WebP; originals are never
          uploaded.
        </p>
        {prepared && (
          <p className="identity-hint">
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
            <Camera size={16} aria-hidden="true" />
            {version ? "Change photo" : "Upload photo"}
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
        {busy && (
          <p role="status" className="identity-status">
            Preparing or saving your photo…
          </p>
        )}
        {(message || error) && (
          <p
            role="status"
            className={`save-message ${error ? "is-error" : "is-success"}`}
            style={{ marginTop: 10 }}
          >
            {error || message}
          </p>
        )}
      </div>
    </section>
  );
}
