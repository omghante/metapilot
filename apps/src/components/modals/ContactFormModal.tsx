"use client";

import { useState, useRef } from "react";
import { X, Plus, Upload, Download, FileSpreadsheet, Check, AlertCircle, Loader2, Users } from "lucide-react";
import { contactsService } from "@/services/contacts";
import { getErrorMessage } from "@/lib/utils/getErrorMessage";

interface ParsedContact {
  name: string; phone_number: string; email?: string; valid: boolean; error?: string;
}

interface ContactFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tenantId?: string;
}

export default function ContactFormModal({ isOpen, onClose, onSuccess, tenantId }: ContactFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"single" | "import">("single");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [formData, setFormData] = useState({ name: "", phone_number: "", email: "", tags: "" });
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importName, setImportName] = useState("");
  const [parsedContacts, setParsedContacts] = useState<ParsedContact[]>([]);

  const parseCSV = (content: string): ParsedContact[] => {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
    const nameIndex = headers.findIndex(h => ['name', 'full name', 'contact name'].includes(h));
    const phoneIndex = headers.findIndex(h => ['phone', 'phone_number', 'phone number', 'mobile', 'whatsapp'].includes(h));
    const emailIndex = headers.findIndex(h => ['email', 'email address'].includes(h));
    if (phoneIndex === -1) return [];
    const contacts: ParsedContact[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      const name = nameIndex !== -1 ? values[nameIndex] || '' : '';
      const phone = values[phoneIndex] || '';
      const email = emailIndex !== -1 ? values[emailIndex] : undefined;
      contacts.push({ name, phone_number: phone, email, valid: phone.length > 0, error: phone.length === 0 ? 'Missing phone' : undefined });
    }
    return contacts;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setFormError("");
    setParsedContacts([]);
    const reader = new FileReader();
    reader.onload = (event) => {
      const parsed = parseCSV(event.target?.result as string);
      if (parsed.length === 0) setFormError("Could not parse CSV. Ensure it has a 'phone' column.");
      else setParsedContacts(parsed);
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const csv = `name,phone,email\nRahul Sharma,+919876543210,rahul@example.com\nPriya Patel,+919123456789,priya@example.com`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'contacts_template.csv';
    link.click();
  };

  // Normalize phone number to +91 format
  const normalizePhone = (phone: string): string => {
    let cleaned = phone.replace(/[\s\-\(\)]/g, ''); // Remove spaces, dashes, parentheses
    if (cleaned.startsWith('+91')) return cleaned;
    if (cleaned.startsWith('91') && cleaned.length > 10) return '+' + cleaned;
    if (cleaned.startsWith('0')) cleaned = cleaned.substring(1); // Remove leading 0
    if (cleaned.length === 10) return '+91' + cleaned; // Indian 10-digit number
    return cleaned.startsWith('+') ? cleaned : '+' + cleaned; // Assume international
  };

  const handleCreateSingle = async () => {
    if (!formData.name || !formData.phone_number) { setFormError("Name and phone are required"); return; }
    setFormLoading(true);
    setFormError("");
    try {
      const normalizedPhone = normalizePhone(formData.phone_number);
      await contactsService.createContact({
        name: formData.name, phone: normalizedPhone, email: formData.email || undefined,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : undefined,
        tenant_id: tenantId,
      } as any);
      setFormData({ name: "", phone_number: "", email: "", tags: "" });
      onSuccess();
      onClose();
    } catch (error: unknown) { setFormError(getErrorMessage(error, 'Failed to create contact')); }
    finally { setFormLoading(false); }
  };

  const handleImport = async () => {
    const validContacts = parsedContacts.filter(c => c.valid);
    if (validContacts.length === 0) { setFormError("No valid contacts to import"); return; }
    setFormLoading(true);
    setFormError("");
    try {
      // Pass tenantId and importName for agency admin support
      await contactsService.importContacts(
        validContacts.map(c => ({ name: c.name, phone_number: c.phone_number, email: c.email })),
        [], // tags
        tenantId, // tenant_id for agency admins
        importName.trim() || undefined // custom name for the import
      );
      setFormSuccess(`Imported ${validContacts.length} contacts!`);
      setTimeout(() => { onSuccess(); onClose(); setFormSuccess(""); setImportFile(null); setImportName(""); setParsedContacts([]); }, 1500);
    } catch (error: unknown) { setFormError(getErrorMessage(error, 'Failed to import')); }
    finally { setFormLoading(false); }
  };

  const resetModal = () => {
    setFormData({ name: "", phone_number: "", email: "", tags: "" });
    setImportFile(null);
    setImportName("");
    setParsedContacts([]);
    setFormError("");
    setFormSuccess("");
  };

  if (!isOpen) return null;
  const validCount = parsedContacts.filter(c => c.valid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !formLoading && (resetModal(), onClose())} />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#0059CF]/15 rounded-lg flex items-center justify-center"><Users className="text-[#0059CF]" size={20} /></div>
              <div><h2 className="text-xl font-bold text-gray-900">Add Contacts{tenantId && <span className="text-sm font-normal text-gray-500 ml-2"></span>}</h2></div>
            </div>
            <button onClick={() => (resetModal(), onClose())} disabled={formLoading} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} className="text-gray-400" /></button>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => setMode("single")} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${mode === "single" ? 'bg-[#0059CF] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Add Single</button>
            <button onClick={() => setMode("import")} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${mode === "import" ? 'bg-[#0059CF] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}><Upload size={16} className="inline mr-2" />Import CSV</button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {formError && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2"><AlertCircle size={16} />{formError}</div>}
          {formSuccess && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm flex items-center gap-2"><Check size={16} />{formSuccess}</div>}

          {mode === "single" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Name *</label><input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none" placeholder="John Doe" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label><div className="flex"><span className="inline-flex items-center px-3 bg-gray-100 border border-r-0 border-gray-200 rounded-l-xl text-gray-600 text-sm font-medium">+91</span><input type="tel" value={formData.phone_number} onChange={e => setFormData({ ...formData, phone_number: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-r-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none" placeholder="9876543210" maxLength={10} /></div></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Email</label><input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none" placeholder="john@example.com" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Tags</label><input type="text" value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none" placeholder="vip, customer" /><p className="text-xs text-gray-400 mt-1">Comma separated</p></div>
            </div>
          ) : (
            <>
              <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-[#0059CF] transition">
                {importFile ? (
                  <div className="flex items-center gap-3 justify-center">
                    <FileSpreadsheet size={24} className="text-green-500" />
                    <div className="text-left"><p className="text-sm font-medium text-gray-900">{importFile.name}</p><p className="text-xs text-gray-400">{(importFile.size / 1024).toFixed(1)} KB</p></div>
                    <button onClick={e => { e.stopPropagation(); setImportFile(null); setParsedContacts([]); }} className="p-1 hover:bg-gray-100 rounded"><X size={16} className="text-gray-400" /></button>
                  </div>
                ) : (<><Upload size={32} className="text-gray-300 mx-auto mb-2" /><p className="text-sm text-gray-500">Click to select CSV file</p></>)}
              </div>
              <input ref={fileInputRef} type="file" onChange={handleFileSelect} className="hidden" accept=".csv" />

              {/* Import Name Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Import Name <span className="text-gray-400">(optional)</span></label>
                <input
                  type="text"
                  value={importName}
                  onChange={e => setImportName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none"
                  placeholder="e.g., VIP Customers, Marketing Campaign List"
                />
                <p className="text-xs text-gray-400 mt-1">Give this import a name for easy identification</p>
              </div>

              <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Need a template?</p>
                <button onClick={downloadTemplate} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/10 hover:bg-[#0059CF]/20 rounded-lg"><Download size={14} />Download Template</button>
              </div>
              {parsedContacts.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Preview ({validCount} valid of {parsedContacts.length})</p>
                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 sticky top-0"><tr><th className="text-left px-3 py-2 text-xs">Status</th><th className="text-left px-3 py-2 text-xs">Name</th><th className="text-left px-3 py-2 text-xs">Phone</th></tr></thead>
                      <tbody className="divide-y divide-gray-100">{parsedContacts.slice(0, 10).map((c, i) => (
                        <tr key={i} className={c.valid ? '' : 'bg-red-50'}><td className="px-3 py-2">{c.valid ? <Check size={14} className="text-green-500" /> : <AlertCircle size={14} className="text-red-500" />}</td><td className="px-3 py-2">{c.name || '-'}</td><td className="px-3 py-2">{c.phone_number || '-'}</td></tr>
                      ))}</tbody>
                    </table>
                    {parsedContacts.length > 10 && <p className="text-xs text-gray-400 text-center py-2">...and {parsedContacts.length - 10} more</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={() => (resetModal(), onClose())} disabled={formLoading} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition">Cancel</button>
          {mode === "single" ? (
            <button onClick={handleCreateSingle} disabled={formLoading} className="flex items-center gap-2 px-6 py-2 bg-[#0059CF] text-white rounded-lg font-medium hover:bg-[#004ab3] transition disabled:opacity-50">{formLoading ? <Loader2 className="animate-spin" size={16} /> : null}Add Contact</button>
          ) : (
            <button onClick={handleImport} disabled={formLoading || validCount === 0} className="flex items-center gap-2 px-6 py-2 bg-[#0059CF] text-white rounded-lg font-medium hover:bg-[#004ab3] transition disabled:opacity-50">{formLoading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}Import {validCount} Contacts</button>
          )}
        </div>
      </div>
    </div>
  );
}
