import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2 } from 'lucide-react';
import { compressImageFileToDataUrl } from '../lib/firebase';

interface ImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  maxImages?: number;
  label?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  images,
  onChange,
  maxImages = 5,
  label = 'Property Photographs',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setError(`You can upload up to ${maxImages} photographs.`);
      return;
    }

    setUploading(true);
    try {
      const selected = Array.from(fileList).slice(0, remaining);
      const encoded: string[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) {
          throw new Error('Only image files (JPG, PNG, WebP) are supported.');
        }
        const dataUrl = await compressImageFileToDataUrl(file);
        encoded.push(dataUrl);
      }
      onChange([...images, ...encoded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process selected photograph.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= maxImages) {
      setError(`Maximum of ${maxImages} photographs reached.`);
      return;
    }
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/src/assets/')) {
      setError('Please enter a valid https:// image URL.');
      return;
    }
    setError(null);
    onChange([...images, trimmed]);
    setUrlInput('');
  };

  const removeImage = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-[#171717]">{label}</label>
        <span className="text-xs text-[#666666] tabular-nums">
          {images.length} / {maxImages} photos
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading || images.length >= maxImages}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#171717] text-sm font-medium text-[#171717] hover:bg-[#171717] hover:text-[#F8F6F1] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <ImagePlus className="w-4 h-4" />
          {uploading ? 'Optimising photos...' : 'Upload Photographs'}
        </button>

        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste an image URL (https://...)"
              className="w-full pl-9 pr-3 py-2.5 border border-[#E9E7E2] bg-white text-sm text-[#171717] focus:border-[#C6A66B]"
            />
          </div>
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim() || images.length >= maxImages}
            className="px-4 py-2.5 bg-[#E9E7E2] text-[#171717] text-sm font-medium hover:bg-[#dad7cf] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            Add URL
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {images.map((src, idx) => (
            <div key={`${src.slice(0, 32)}_${idx}`} className="relative aspect-[4/3] border border-[#E9E7E2] bg-[#F8F6F1] overflow-hidden group">
              <img
                src={src}
                alt={`Uploaded property view ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute top-2 right-2 w-8 h-8 bg-[#171717]/80 text-[#F8F6F1] flex items-center justify-center hover:bg-[#8C2D2D] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
