"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Loader2, Eye, Trash2, Image, Video, FileText, Music, Upload, X, Download } from "lucide-react";
import { mediaService, MediaAsset } from "@/services/media";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { logger } from "@/lib/utils/logger";

export default function MediaPage() {
  const { isTenantAdmin, isTenantUser } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  
  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  
  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    mediaId: string;
    mediaName: string;
  }>({ isOpen: false, mediaId: "", mediaName: "" });

  // View modal state
  const [selectedMedia, setSelectedMedia] = useState<MediaAsset | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  // Protect route - only tenant users
  useEffect(() => {
    if (!isTenantAdmin && !isTenantUser) {
      router.push("/dashboard");
    }
  }, [isTenantAdmin, isTenantUser, router]);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const data = await mediaService.getMedia();
      setMedia(data.results || data || []);
    } catch (error) {
      logger.error("Failed to fetch media", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const openDeleteConfirm = (asset: MediaAsset) => {
    setConfirmDialog({
      isOpen: true,
      mediaId: asset.id,
      mediaName: asset.name,
    });
  };

  const handleDeleteConfirm = async () => {
    setActionLoading(confirmDialog.mediaId);
    try {
      await mediaService.deleteMedia(confirmDialog.mediaId);
      await fetchMedia();
      setConfirmDialog({ isOpen: false, mediaId: "", mediaName: "" });
    } catch (error) {
      logger.error("Failed to delete media", error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewMedia = (asset: MediaAsset) => {
    setSelectedMedia(asset);
    setViewModalOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadFile(file);
      if (!uploadName) {
        setUploadName(file.name.split('.')[0]);
      }
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) {
      setUploadError("Please select a file");
      return;
    }

    setUploading(true);
    setUploadError("");

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('name', uploadName || uploadFile.name);
      if (uploadDescription) {
        formData.append('description', uploadDescription);
      }

      await mediaService.uploadMedia(formData);
      await fetchMedia();
      setUploadModalOpen(false);
      setUploadFile(null);
      setUploadName("");
      setUploadDescription("");
    } catch (error: any) {
      logger.error("Failed to upload media", error);
      setUploadError(error.message || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const getAssetIcon = (assetType: string) => {
    switch (assetType) {
      case 'IMAGE': return <Image size={20} className="text-blue-500" />;
      case 'VIDEO': return <Video size={20} className="text-purple-500" />;
      case 'AUDIO': return <Music size={20} className="text-green-500" />;
      default: return <FileText size={20} className="text-gray-500" />;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (!isTenantAdmin && !isTenantUser) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Media Library</h1>
          <p className="text-gray-500">Manage your images, videos, and documents</p>
        </div>
        <button
          onClick={() => setUploadModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition"
        >
          
          Upload Media
        </button>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-[#0059CF]" size={32} />
        </div>
      ) : media.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Image size={32} className="text-gray-400" />
          </div>
          <p className="text-gray-500 mb-2">No media files yet</p>
          <button
            onClick={() => setUploadModalOpen(true)}
            className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
          >
            Upload your first file →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {media.map((asset) => (
            <div
              key={asset.id}
              className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-md transition"
            >
              {/* Image Preview or Icon */}
              {asset.asset_type === 'IMAGE' && asset.file_url ? (
                <div className="relative aspect-square bg-gray-100">
                  <img
                    src={asset.file_url}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                  <div className="hidden absolute inset-0 flex items-center justify-center bg-gray-100">
                    <Image size={32} className="text-gray-300" />
                  </div>
                </div>
              ) : (
                <div className="aspect-square bg-gray-50 flex items-center justify-center">
                  <div className="w-12 h-12 bg-white rounded-lg border border-gray-200 flex items-center justify-center">
                    {getAssetIcon(asset.asset_type)}
                  </div>
                </div>
              )}
              
              {/* Info Section with Actions */}
              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">{asset.name}</h4>
                    <p className="text-xs text-gray-400 truncate">{formatFileSize(asset.file_size)}</p>
                  </div>
                  {/* Action Icons - always visible, color on hover */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleViewMedia(asset)}
                      className="p-1.5 text-gray-400 hover:text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => openDeleteConfirm(asset)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => !uploading && setUploadModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">Upload Media</h2>
              <p className="text-sm text-gray-500 mt-1">Add images, videos, or documents</p>
            </div>
            <div className="p-6 space-y-4">
              {uploadError && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{uploadError}</div>
              )}
              
              {/* File Upload */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition"
              >
                {uploadFile ? (
                  <div className="flex items-center gap-3 justify-center">
                    <FileText size={24} className="text-blue-500" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-gray-900">{uploadFile.name}</p>
                      <p className="text-xs text-gray-400">{formatFileSize(uploadFile.size)}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setUploadFile(null); }}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      <X size={16} className="text-gray-400" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Click to select a file</p>
                    <p className="text-xs text-gray-400 mt-1">Images, videos, documents up to 10MB</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="File name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description (Optional)</label>
                <textarea
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Add a description..."
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setUploadModalOpen(false)}
                disabled={uploading}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading || !uploadFile}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0059CF] hover:bg-[#004ab3] rounded-lg transition disabled:opacity-50 flex items-center gap-2"
              >
                {uploading && <Loader2 className="animate-spin" size={16} />}
                Upload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewModalOpen && selectedMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => { setViewModalOpen(false); setSelectedMedia(null); }} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{selectedMedia.name}</h2>
              <button
                onClick={() => { setViewModalOpen(false); setSelectedMedia(null); }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="p-6">
              {/* Preview */}
              {selectedMedia.asset_type === 'IMAGE' && selectedMedia.file_url && (
                <img src={selectedMedia.file_url} alt={selectedMedia.name} className="w-full rounded-lg mb-4" />
              )}
              {selectedMedia.asset_type === 'VIDEO' && selectedMedia.file_url && (
                <video src={selectedMedia.file_url} controls className="w-full rounded-lg mb-4" />
              )}
              {selectedMedia.asset_type === 'AUDIO' && selectedMedia.file_url && (
                <audio src={selectedMedia.file_url} controls className="w-full mb-4" />
              )}
              
              {/* Details */}
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-gray-500 uppercase mb-1">File Name</p><p className="text-sm font-medium text-gray-900">{selectedMedia.file_name}</p></div>
                <div><p className="text-xs text-gray-500 uppercase mb-1">Type</p><p className="text-sm font-medium text-gray-900">{selectedMedia.asset_type}</p></div>
                <div><p className="text-xs text-gray-500 uppercase mb-1">Size</p><p className="text-sm font-medium text-gray-900">{formatFileSize(selectedMedia.file_size)}</p></div>
                <div><p className="text-xs text-gray-500 uppercase mb-1">Uploaded</p><p className="text-sm font-medium text-gray-900">{new Date(selectedMedia.created_at).toLocaleDateString()}</p></div>
              </div>
              {selectedMedia.description && (
                <div className="mt-4"><p className="text-xs text-gray-500 uppercase mb-1">Description</p><p className="text-sm text-gray-700">{selectedMedia.description}</p></div>
              )}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-between">
              {selectedMedia.file_url && (
                <a
                  href={selectedMedia.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition"
                >
                  <Download size={16} />
                  Download
                </a>
              )}
              <button
                onClick={() => openDeleteConfirm(selectedMedia)}
                className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, mediaId: "", mediaName: "" })}
        onConfirm={handleDeleteConfirm}
        title="Delete Media"
        message={`Are you sure you want to delete "${confirmDialog.mediaName}"?`}
        confirmText="Delete"
        variant="danger"
        loading={actionLoading === confirmDialog.mediaId}
      />
    </div>
  );
}
