"use client";

import { useState, useRef } from "react";
import { X, Upload, Image, FileImage, FileVideo, FileText, Loader2, AlertCircle } from "lucide-react";
import { mediaService } from "@/services/media";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

interface MediaUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tenantId?: string;
}

export default function MediaUploadModal({ isOpen, onClose, onSuccess, tenantId }: MediaUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <FileImage size={24} className="text-blue-500" />;
    if (file.type.startsWith('video/')) return <FileVideo size={24} className="text-purple-500" />;
    return <FileText size={24} className="text-orange-500" />;
  };

  const handleUpload = async () => {
    if (!file) { setError("Please select a file"); return; }
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('name', formData.name || file.name);
      form.append('description', formData.description);
      if (tenantId) form.append('tenant_id', tenantId);
      await mediaService.uploadMedia(form);
      resetModal();
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to upload'));
    }
    finally { setUploading(false); }
  };

  const resetModal = () => {
    setFile(null);
    setFormData({ name: "", description: "" });
    setError("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !uploading && (resetModal(), onClose())} />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full">
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#0059CF]/15 rounded-lg flex items-center justify-center"><Image className="text-[#0059CF]" size={20} /></div>
              <div><h2 className="text-xl font-bold text-gray-900">Upload Media{tenantId && <span className="text-sm font-normal text-gray-500 ml-2">(for client)</span>}</h2></div>
            </div>
            <button onClick={() => (resetModal(), onClose())} disabled={uploading} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} className="text-gray-400" /></button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2"><AlertCircle size={16} />{error}</div>}

          <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-[#0059CF] transition">
            {file ? (
              <div className="flex items-center gap-3 justify-center">
                {getFileIcon(file)}
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900">{file.name}</p>
                  <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB • {file.type.split('/')[0]}</p>
                </div>
                <button onClick={e => { e.stopPropagation(); setFile(null); }} className="p-1 hover:bg-gray-100 rounded"><X size={16} className="text-gray-400" /></button>
              </div>
            ) : (
              <>
                <Upload size={32} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Click to select file</p>
                <p className="text-xs text-gray-400 mt-1">Images, Videos, Documents</p>
              </>
            )}
          </div>
          <input ref={fileInputRef} type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="hidden" accept="image/*,video/*,.pdf,.doc,.docx" />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
            <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none" placeholder={file?.name || "Asset name"} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={2} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none resize-none" placeholder="Optional description" />
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={() => (resetModal(), onClose())} disabled={uploading} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition">Cancel</button>
          <button onClick={handleUpload} disabled={uploading || !file} className="flex items-center gap-2 px-6 py-2 bg-[#0059CF] text-white rounded-lg font-medium hover:bg-[#004ab3] transition disabled:opacity-50">
            {uploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}Upload
          </button>
        </div>
      </div>
    </div>
  );
}
