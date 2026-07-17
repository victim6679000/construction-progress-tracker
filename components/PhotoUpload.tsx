"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, X, Loader2, ImagePlus } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { STORAGE_BUCKET } from "@/lib/constants";
import Button from "./Button";
import type { SitePhoto } from "@/types";

interface PhotoUploadProps {
  projectId: string;
  stageId: string;
  subStageId?: string | null;
  photos: SitePhoto[];
  onUploaded: (photo: SitePhoto) => void;
  onDeleted: (photoId: string) => void;
}

export default function PhotoUpload({
  projectId,
  stageId,
  subStageId = null,
  photos,
  onUploaded,
  onDeleted,
}: PhotoUploadProps) {
  const supabase = createSupabaseBrowserClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  }

  function cancelPending() {
    setPendingFile(null);
    setPreviewUrl(null);
    setNote("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleUpload() {
    if (!pendingFile) return;
    setUploading(true);
    setError(null);
    try {
      const ext = pendingFile.name.split(".").pop() || "jpg";
      const path = `${projectId}/${stageId}/${uuidv4()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, pendingFile, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: photoRow, error: insertError } = await supabase
        .from("site_photos")
        .insert({
          project_id: projectId,
          stage_id: stageId,
          sub_stage_id: subStageId,
          storage_path: path,
          note: note.trim(),
          uploaded_by: user?.id ?? null,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      onUploaded(photoRow as SitePhoto);
      cancelPending();
    } catch (err: any) {
      setError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photo: SitePhoto) {
    const { error: storageError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([photo.storage_path]);
    if (storageError) {
      setError(storageError.message);
      return;
    }
    const { error: dbError } = await supabase
      .from("site_photos")
      .delete()
      .eq("id", photo.id);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    onDeleted(photo.id);
  }

  function publicUrl(path: string) {
    return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!pendingFile ? (
        <Button
          variant="outline"
          size="lg"
          fullWidth
          onClick={() => fileInputRef.current?.click()}
        >
          <Camera className="h-5 w-5" /> Add Site Photo
        </Button>
      ) : (
        <div className="border border-navy-100 rounded-2xl p-4 space-y-3 animate-slide-up">
          <div className="relative rounded-xl overflow-hidden aspect-video bg-navy-50">
            {previewUrl && (
              <Image src={previewUrl} alt="Preview" fill className="object-cover" />
            )}
            <button
              onClick={cancelPending}
              className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/50 text-white flex items-center justify-center"
              aria-label="Remove photo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note about this photo (optional)..."
            rows={2}
            className="w-full rounded-xl border border-navy-100 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-navy-400 resize-none"
          />
          <Button
            fullWidth
            size="lg"
            onClick={handleUpload}
            loading={uploading}
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-danger-600">{error}</p>}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
          {photos.map((photo) => (
            <div key={photo.id} className="relative group rounded-xl overflow-hidden bg-navy-50 aspect-square">
              <Image
                src={publicUrl(photo.storage_path)}
                alt={photo.note || "Site photo"}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 50vw, 33vw"
              />
              {photo.note && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                  <p className="text-white text-xs line-clamp-2">{photo.note}</p>
                </div>
              )}
              <button
                onClick={() => handleDelete(photo)}
                className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Delete photo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length === 0 && !pendingFile && (
        <div className="flex flex-col items-center justify-center py-6 text-navy-300">
          <ImagePlus className="h-8 w-8 mb-2" strokeWidth={1.5} />
          <p className="text-xs">No photos yet for this stage</p>
        </div>
      )}
    </div>
  );
}
