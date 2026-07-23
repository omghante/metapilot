"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, List, Loader2, Eye, Edit, Trash2, Users, Phone, Mail, Upload, FileSpreadsheet, X, Check, AlertCircle, ChevronLeft, ChevronRight, Download, Clock, CheckCircle, XCircle, Search } from "lucide-react";
import { contactsService } from "@/services/contacts";
import { Contact, ContactImport } from "@/types";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { logger } from "@/lib/utils/logger";

type ViewMode = "list" | "create";

interface ParsedContact {
  name: string;
  phone_number: string;
  email?: string;
  valid: boolean;
  error?: string;
}

const ITEMS_PER_PAGE = 20;

export default function ContactsPage() {
  const { isTenantAdmin, isTenantUser } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Contact Imports (uploaded files)
  const [contactImports, setContactImports] = useState<ContactImport[]>([]);
  const [contactImportsLoading, setContactImportsLoading] = useState(true);
  const [deletingImportId, setDeletingImportId] = useState<string | null>(null);
  const [importDeleteConfirm, setImportDeleteConfirm] = useState<{
    isOpen: boolean;
    importId: string;
    importName: string;
  }>({ isOpen: false, importId: "", importName: "" });


  // Form state
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    phone_number: "",
    email: "",
    tags: "",
  });

  // Import modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importName, setImportName] = useState("");
  const [parsedContacts, setParsedContacts] = useState<ParsedContact[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState("");

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    contactId: string;
    contactName: string;
  }>({ isOpen: false, contactId: "", contactName: "" });

  // View/Edit modal state
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editData, setEditData] = useState({
    name: "",
    phone_number: "",
    email: "",
  });

  // Protect route - only tenant users
  useEffect(() => {
    if (!isTenantAdmin && !isTenantUser) {
      router.push("/dashboard");
    }
  }, [isTenantAdmin, isTenantUser, router]);

  const fetchContacts = useCallback(async (page = 1, search?: string) => {
    setLoading(true);
    try {
      const data = await contactsService.getContacts(page, undefined, ITEMS_PER_PAGE, search || undefined);
      setContacts(data.results || data || []);
      setTotalCount(data.count || data.results?.length || 0);
      setCurrentPage(page);
      setSelectedIds(new Set()); // Clear selection on page change
    } catch (error) {
      logger.error("Failed to fetch contacts", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetchContacts(1, searchTerm);
  }, [searchTerm, fetchContacts]);

  const fetchContactImports = useCallback(async () => {
    setContactImportsLoading(true);
    try {
      const data = await contactsService.getContactImports();
      setContactImports(data.results || data || []);
    } catch (error) {
      logger.error("Failed to fetch contact imports", error);
    } finally {
      setContactImportsLoading(false);
    }
  }, []);

  const handleDeleteImport = async (importId: string) => {
    setDeletingImportId(importId);
    try {
      await contactsService.deleteContactImport(importId, true);
      setContactImports(prev => prev.filter(i => i.id !== importId));
      setImportDeleteConfirm({ isOpen: false, importId: "", importName: "" });
      // Refresh contacts since batch contacts were deleted
      await fetchContacts(currentPage, searchTerm);
    } catch (error) {
      logger.error("Failed to delete import", error);
    } finally {
      setDeletingImportId(null);
    }
  };

  const getImportStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; icon: any }> = {
      completed: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
      processing: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock },
      failed: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle },
    };
    const style = styles[status] || styles.processing;
    const Icon = style.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${style.bg} ${style.text}`}>
        <Icon size={12} />
        {status}
      </span>
    );
  };

  useEffect(() => {
    fetchContactImports();
  }, [fetchContactImports]);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

  // Bulk selection helpers
  const allOnPageSelected = contacts.length > 0 && contacts.every(c => selectedIds.has(c.id));
  const someOnPageSelected = contacts.some(c => selectedIds.has(c.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      // Deselect all on current page
      setSelectedIds(prev => {
        const next = new Set(prev);
        contacts.forEach(c => next.delete(c.id));
        return next;
      });
    } else {
      // Select all on current page
      setSelectedIds(prev => {
        const next = new Set(prev);
        contacts.forEach(c => next.add(c.id));
        return next;
      });
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleteLoading(true);
    try {
      await contactsService.bulkDeleteContacts(Array.from(selectedIds));
      setSelectedIds(new Set());
      setBulkDeleteConfirmOpen(false);
      await fetchContacts(currentPage, searchTerm);
    } catch (error) {
      logger.error("Failed to bulk delete contacts", error);
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const openDeleteConfirm = (contact: Contact) => {
    setConfirmDialog({
      isOpen: true,
      contactId: contact.id,
      contactName: contact.name || 'Unnamed',
    });
  };

  const handleDeleteConfirm = async () => {
    setActionLoading(confirmDialog.contactId);
    try {
      await contactsService.deleteContact(confirmDialog.contactId);
      await fetchContacts(currentPage, searchTerm);
      setConfirmDialog({ isOpen: false, contactId: "", contactName: "" });
    } catch (error) {
      logger.error("Failed to delete contact", error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewContact = async (contact: Contact) => {
    try {
      const fullContact = await contactsService.getContact(contact.id);
      setSelectedContact(fullContact);
      setViewModalOpen(true);
    } catch (error) {
      logger.error("Failed to fetch contact details", error);
      setSelectedContact(contact);
      setViewModalOpen(true);
    }
  };

  const handleEditContact = (contact: Contact) => {
    setSelectedContact(contact);
    setEditData({
      name: contact.name || "",
      phone_number: contact.phone_number || contact.phone || "",
      email: contact.email || "",
    });
    setEditModalOpen(true);
  };

  const handleUpdateContact = async () => {
    if (!selectedContact) return;
    setEditLoading(true);
    try {
      await contactsService.updateContact(selectedContact.id, editData);
      await fetchContacts(currentPage, searchTerm);
      setEditModalOpen(false);
      setSelectedContact(null);
    } catch (error) {
      logger.error("Failed to update contact", error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleCreateSubmit = async () => {
    if (!formData.name || !formData.phone_number) {
      setFormError("Name and phone number are required");
      return;
    }

    setFormLoading(true);
    setFormError("");

    try {
      await contactsService.createContact({
        name: formData.name,
        phone: formData.phone_number,  // Backend expects 'phone' not 'phone_number'
        email: formData.email || undefined,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : undefined,
      });
      await fetchContacts(1, searchTerm);
      setViewMode("list");
      setFormData({ name: "", phone_number: "", email: "", tags: "" });
    } catch (error: any) {
      logger.error("Failed to create contact", error);
      setFormError(error.message || "Failed to create contact");
    } finally {
      setFormLoading(false);
    }
  };

  // Parse CSV content
  const parseCSV = (content: string): ParsedContact[] => {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
    const nameIndex = headers.findIndex(h => h === 'name' || h === 'full name' || h === 'contact name');
    const phoneIndex = headers.findIndex(h => h === 'phone' || h === 'phone_number' || h === 'phone number' || h === 'mobile' || h === 'whatsapp');
    const emailIndex = headers.findIndex(h => h === 'email' || h === 'email address');

    if (nameIndex === -1 || phoneIndex === -1) {
      return [];
    }

    const contacts: ParsedContact[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      const name = values[nameIndex] || '';
      const phone = values[phoneIndex] || '';
      const email = emailIndex !== -1 ? values[emailIndex] : undefined;

      const valid = name.length > 0 && phone.length > 0;
      contacts.push({
        name,
        phone_number: phone,
        email: email || undefined,
        valid,
        error: !valid ? 'Missing name or phone number' : undefined,
      });
    }
    return contacts;
  };

  // Handle file selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    setImportError("");
    setImportSuccess("");
    setParsedContacts([]);

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (extension === 'csv') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const parsed = parseCSV(content);
        if (parsed.length === 0) {
          setImportError("Could not parse CSV. Please ensure it has 'name' and 'phone' columns.");
        } else {
          setParsedContacts(parsed);
        }
      };
      reader.readAsText(file);
    } else if (extension === 'xlsx' || extension === 'xls') {
      try {
        const XLSX = await import('xlsx');
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = event.target?.result;
            const workbook = XLSX.read(data, { type: 'binary' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(sheet);

            const contacts: ParsedContact[] = jsonData.map((row: any) => {
              const name = row.name || row.Name || row['Full Name'] || row['Contact Name'] || '';
              const phone = row.phone || row.Phone || row.phone_number || row['Phone Number'] || row.mobile || row.Mobile || row.whatsapp || row.WhatsApp || '';
              const email = row.email || row.Email || row['Email Address'] || undefined;

              const valid = name.length > 0 && phone.toString().length > 0;
              return {
                name: name.toString(),
                phone_number: phone.toString(),
                email: email?.toString(),
                valid,
                error: !valid ? 'Missing name or phone number' : undefined,
              };
            });

            if (contacts.length === 0) {
              setImportError("No contacts found in the file.");
            } else {
              setParsedContacts(contacts);
            }
          } catch (err) {
            setImportError("Failed to parse Excel file. Please check the format.");
          }
        };
        reader.readAsBinaryString(file);
      } catch (err) {
        setImportError("Excel file parsing not supported. Please use CSV format.");
      }
    } else {
      setImportError("Please upload a CSV or XLSX file.");
    }
  };

  // Handle import submit
  const handleImportSubmit = async () => {
    const validContacts = parsedContacts.filter(c => c.valid);
    if (validContacts.length === 0) {
      setImportError("No valid contacts to import.");
      return;
    }

    setImportLoading(true);
    setImportError("");

    try {
      await contactsService.importContacts(validContacts.map(c => ({
        name: c.name,
        phone_number: c.phone_number,
        email: c.email,
      })), undefined, undefined, importName || undefined);

      // Refresh the contact imports and contacts lists
      await Promise.all([fetchContacts(1, searchTerm), fetchContactImports()]);
      setImportSuccess(`Successfully imported ${validContacts.length} contacts!`);
      setTimeout(() => {
        setImportModalOpen(false);
        setImportFile(null);
        setImportName("");
        setParsedContacts([]);
        setImportSuccess("");
      }, 2000);
    } catch (error: any) {
      logger.error("Failed to import contacts", error);
      setImportError(error.message || "Failed to import contacts");
    } finally {
      setImportLoading(false);
    }
  };

  // Reset import modal
  const resetImportModal = () => {
    setImportModalOpen(false);
    setImportFile(null);
    setImportName("");
    setParsedContacts([]);
    setImportError("");
    setImportSuccess("");
  };

  // Download sample template
  const downloadTemplate = () => {
    const csvContent = `name,phone,email
Rahul Sharma,+919876543210,rahul@example.com
Priya Patel,+919123456789,priya@example.com
Amit Kumar,+919555443322,amit@example.com
Sneha Reddy,+919444332211,sneha@example.com
Vikram Singh,+919333221100,vikram@example.com`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'contacts_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Pagination handlers
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      fetchContacts(page, searchTerm);
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  if (!isTenantAdmin && !isTenantUser) return null;

  const validCount = parsedContacts.filter(c => c.valid).length;
  const invalidCount = parsedContacts.filter(c => !c.valid).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-500">Manage your WhatsApp contacts</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${viewMode === "list" ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:bg-gray-50"
              }`}
          >
            <List size={18} />
            All Contacts
          </button>
          <button
            onClick={() => setImportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition"
          >
            <Upload size={18} />
            Import
          </button>
          <button
            onClick={() => setViewMode("create")}
            className="flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition"
          >
            <Plus size={18} />
            Add Contact
          </button>
        </div>
      </div>

      {/* Uploaded Files Section */}
      {viewMode === "list" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Uploaded Files</h3>
              <p className="text-sm text-gray-500">{contactImports.length} file{contactImports.length !== 1 ? 's' : ''} • {totalCount} total contacts</p>
            </div>
          </div>

          {contactImportsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-gray-400" size={28} />
            </div>
          ) : contactImports.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-100">
              <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <FileSpreadsheet size={24} className="text-gray-400" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">No files uploaded</h4>
              <p className="text-sm text-gray-500 mb-4">Import contacts from a CSV or Excel file</p>
              <button onClick={() => setImportModalOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-[#0059CF] text-white rounded-lg text-sm font-medium hover:bg-[#004ab3] transition">
                <Upload size={16} />Import Contacts
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {contactImports.map((imp) => (
                <div
                  key={imp.id}
                  className="group bg-white rounded-xl border border-gray-200 p-4 hover:border-gray-300 hover:shadow-sm transition-all"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                      <FileSpreadsheet size={18} className="text-gray-600" />
                    </div>
                    <div className="flex items-center gap-2">
                      {getImportStatusBadge(imp.status)}
                      <button
                        onClick={() => setImportDeleteConfirm({
                          isOpen: true,
                          importId: imp.id,
                          importName: imp.name || imp.file_name,
                        })}
                        disabled={deletingImportId === imp.id}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                        title="Delete batch and its contacts"
                      >
                        {deletingImportId === imp.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* File Info */}
                  <h4 className="font-medium text-gray-900 truncate text-sm mb-0.5">{imp.name || imp.file_name}</h4>
                  {imp.name && (
                    <p className="text-xs text-gray-400 truncate mb-2">{imp.file_name}</p>
                  )}
                  {!imp.name && <div className="mb-2"></div>}

                  {/* Stats Row */}
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                    <span>{new Date(imp.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    <span>•</span>
                    <span>{imp.total_rows} rows</span>
                  </div>

                  {/* Import Stats */}
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-green-600 font-medium">{imp.imported_count} new</span>
                    {imp.duplicate_count > 0 && <span className="text-[#0059CF] font-medium">{imp.duplicate_count} updated</span>}
                    {imp.error_count > 0 && <span className="text-red-500 font-medium">{imp.error_count} errors</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === "list" && (
        <>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-[#0059CF]" size={32} />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Search Bar */}
              <div className="p-4 border-b border-gray-200">
                <div className="relative max-w-sm">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by name, phone, or email..."
                    className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0059CF] focus:border-transparent outline-none transition-all"
                  />
                  {searchInput && (
                    <button
                      onClick={() => setSearchInput("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="pl-6 pr-2 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        ref={(el) => { if (el) el.indeterminate = someOnPageSelected && !allOnPageSelected; }}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-gray-300 text-[#0059CF] focus:ring-[#0059CF] cursor-pointer"
                        title="Select all on this page"
                      />
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Created</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {contacts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                            <Users size={24} className="text-gray-400" />
                          </div>
                          <p className="text-gray-500">No contacts yet</p>
                          <div className="flex gap-3">
                            <button
                              onClick={() => setImportModalOpen(true)}
                              className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
                            >
                              Import from file →
                            </button>
                            <span className="text-gray-300">or</span>
                            <button
                              onClick={() => setViewMode("create")}
                              className="text-[#0059CF] hover:text-[#004ab3] text-sm font-medium"
                            >
                              Add manually →
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    contacts.map((contact) => (
                      <tr key={contact.id} className={`hover:bg-gray-50 transition-colors ${selectedIds.has(contact.id) ? 'bg-blue-50/50' : ''}`}>
                        <td className="pl-6 pr-2 py-4 w-10">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(contact.id)}
                            onChange={() => toggleSelectOne(contact.id)}
                            className="w-4 h-4 rounded border-gray-300 text-[#0059CF] focus:ring-[#0059CF] cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-green-600 rounded-full flex items-center justify-center text-white font-semibold text-xs uppercase">
                              {(contact.name || '??').substring(0, 2)}
                            </div>
                            <div className="font-medium text-gray-900 text-sm">{contact.name || 'Unnamed'}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone size={14} className="text-gray-400" />
                            {contact.phone_number || contact.phone}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {contact.email || '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(contact.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            {actionLoading === contact.id ? (
                              <Loader2 className="animate-spin text-gray-400" size={18} />
                            ) : (
                              <>
                                <button onClick={() => handleViewContact(contact)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition" title="View"><Eye size={18} /></button>
                                <button onClick={() => handleEditContact(contact)} className="p-2 text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition" title="Edit"><Edit size={18} /></button>
                                <button onClick={() => openDeleteConfirm(contact)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition" title="Delete"><Trash2 size={18} /></button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              {contacts.length > 0 && (
                <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Showing <span className="font-medium">{startItem}-{endItem}</span> of <span className="font-medium">{totalCount}</span> contacts
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    {getPageNumbers().map((page, idx) => (
                      typeof page === 'number' ? (
                        <button
                          key={idx}
                          onClick={() => goToPage(page)}
                          className={`min-w-[36px] h-9 px-3 rounded-lg text-sm font-medium transition ${currentPage === page
                            ? 'bg-[#0059CF] text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                          {page}
                        </button>
                      ) : (
                        <span key={idx} className="px-2 text-gray-400">...</span>
                      )
                    ))}
                    <button
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* CREATE VIEW */}
      {viewMode === "create" && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Add New Contact</h2>

          {formError && (
            <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100">{formError}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
              <input
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="+919876543210"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="john@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="vip, customer"
              />
              <p className="text-xs text-gray-400 mt-1">Separate tags with commas</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <button onClick={() => setViewMode("list")} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition">Cancel</button>
            <button onClick={handleCreateSubmit} disabled={formLoading} className="px-6 py-2 text-sm font-medium text-white bg-[#0059CF] hover:bg-[#004ab3] rounded-lg transition disabled:opacity-50 flex items-center gap-2">
              {formLoading && <Loader2 className="animate-spin" size={16} />}
              Add Contact
            </button>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => !importLoading && resetImportModal()} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Import Contacts</h2>
                  <p className="text-sm text-gray-500 mt-1">Upload a CSV or Excel file</p>
                </div>
                <button onClick={resetImportModal} disabled={importLoading} className="p-2 hover:bg-gray-100 rounded-lg transition">
                  <X size={20} className="text-gray-500" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {importError && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle size={16} />
                  {importError}
                </div>
              )}

              {importSuccess && (
                <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm flex items-center gap-2">
                  <Check size={16} />
                  {importSuccess}
                </div>
              )}

              {/* Import Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Import Name</label>
                <input
                  type="text"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="e.g., Q4 Marketing Leads"
                />
                <p className="text-xs text-gray-400 mt-1">Give your import a name for easy identification</p>
              </div>

              {/* File Upload */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition"
              >
                {importFile ? (
                  <div className="flex items-center gap-3 justify-center">
                    <FileSpreadsheet size={24} className="text-green-500" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-gray-900">{importFile.name}</p>
                      <p className="text-xs text-gray-400">{(importFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setImportFile(null); setParsedContacts([]); }}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      <X size={16} className="text-gray-400" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Click to select a file</p>
                    <p className="text-xs text-gray-400 mt-1">Supports CSV and XLSX files</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                accept=".csv,.xlsx,.xls"
              />

              {/* File Requirements */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-gray-700">File Requirements:</p>
                  <button
                    onClick={downloadTemplate}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/10 hover:bg-[#0059CF]/15 rounded-lg transition"
                  >
                    <Download size={14} />
                    Download Template
                  </button>
                </div>
                <ul className="text-xs text-gray-500 space-y-1">
                  <li>• Must have a <strong>name</strong> column (or "Full Name", "Contact Name")</li>
                  <li>• Must have a <strong>phone</strong> column (or "Phone Number", "Mobile", "WhatsApp")</li>
                  <li>• Optional: <strong>email</strong> column</li>
                </ul>
              </div>

              {/* Preview */}
              {parsedContacts.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium text-gray-700">Preview ({parsedContacts.length} contacts found)</p>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-green-600">{validCount} valid</span>
                      {invalidCount > 0 && <span className="text-red-500">{invalidCount} invalid</span>}
                    </div>
                  </div>
                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Status</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Name</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Phone</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Email</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {parsedContacts.slice(0, 10).map((contact, idx) => (
                          <tr key={idx} className={contact.valid ? '' : 'bg-red-50'}>
                            <td className="px-3 py-2">
                              {contact.valid ? (
                                <Check size={14} className="text-green-500" />
                              ) : (
                                <AlertCircle size={14} className="text-red-500" />
                              )}
                            </td>
                            <td className="px-3 py-2 text-gray-900">{contact.name || '-'}</td>
                            <td className="px-3 py-2 text-gray-600">{contact.phone_number || '-'}</td>
                            <td className="px-3 py-2 text-gray-500">{contact.email || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {parsedContacts.length > 10 && (
                      <p className="text-xs text-gray-400 text-center py-2">
                        ... and {parsedContacts.length - 10} more
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={resetImportModal}
                disabled={importLoading}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleImportSubmit}
                disabled={importLoading || validCount === 0}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0059CF] hover:bg-[#004ab3] rounded-lg transition disabled:opacity-50 flex items-center gap-2"
              >
                {importLoading && <Loader2 className="animate-spin" size={16} />}
                Import {validCount} Contacts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog — Single Delete */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, contactId: "", contactName: "" })}
        onConfirm={handleDeleteConfirm}
        title="Delete Contact"
        message={`Are you sure you want to delete "${confirmDialog.contactName}"?`}
        confirmText="Delete"
        variant="danger"
        loading={actionLoading === confirmDialog.contactId}
      />

      {/* Confirm Dialog — Bulk Delete */}
      <ConfirmDialog
        isOpen={bulkDeleteConfirmOpen}
        onClose={() => setBulkDeleteConfirmOpen(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected Contacts"
        message={`Are you sure you want to delete ${selectedIds.size} selected contact(s)? This action cannot be undone.`}
        confirmText={`Delete ${selectedIds.size} Contact(s)`}
        variant="danger"
        loading={bulkDeleteLoading}
      />

      {/* Confirm Dialog — Batch/Import Delete */}
      <ConfirmDialog
        isOpen={importDeleteConfirm.isOpen}
        onClose={() => setImportDeleteConfirm({ isOpen: false, importId: "", importName: "" })}
        onConfirm={() => handleDeleteImport(importDeleteConfirm.importId)}
        title="Delete Import Batch"
        message={`Are you sure you want to delete "${importDeleteConfirm.importName}" and all contacts imported from this batch? This action cannot be undone.`}
        confirmText="Delete Batch & Contacts"
        variant="danger"
        loading={deletingImportId === importDeleteConfirm.importId}
      />

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white rounded-xl shadow-2xl px-6 py-3 flex items-center gap-4 animate-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#0059CF] rounded-full flex items-center justify-center text-xs font-bold">
              {selectedIds.size}
            </div>
            <span className="text-sm font-medium">contact{selectedIds.size !== 1 ? 's' : ''} selected</span>
          </div>
          <div className="w-px h-6 bg-gray-700" />
          <button
            onClick={() => setBulkDeleteConfirmOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition"
          >
            <Trash2 size={16} />
            Delete Selected
          </button>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="flex items-center gap-1.5 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg text-sm transition"
          >
            <X size={16} />
            Clear
          </button>
        </div>
      )}

      {/* View Modal */}
      {viewModalOpen && selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => { setViewModalOpen(false); setSelectedContact(null); }} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full mx-4">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center text-white font-bold text-lg uppercase">{(selectedContact.name || '??').substring(0, 2)}</div>
                <h2 className="text-xl font-bold text-gray-900">{selectedContact.name || 'Unnamed'}</h2>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Phone</p><p className="text-sm font-medium text-gray-900">{selectedContact.phone_number}</p></div>
                <div><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Email</p><p className="text-sm font-medium text-gray-900">{selectedContact.email || 'Not set'}</p></div>
                <div><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Created</p><p className="text-sm font-medium text-gray-900">{new Date(selectedContact.created_at).toLocaleDateString()}</p></div>
                <div><p className="text-xs text-gray-500 uppercase tracking-wide mb-1">ID</p><p className="text-xs font-mono text-gray-500">{selectedContact.id}</p></div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => { setViewModalOpen(false); handleEditContact(selectedContact); }} className="px-4 py-2 text-sm font-medium text-[#0059CF] hover:bg-[#0059CF]/10 rounded-lg transition">Edit</button>
              <button onClick={() => { setViewModalOpen(false); setSelectedContact(null); }} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalOpen && selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => { if (!editLoading) { setEditModalOpen(false); setSelectedContact(null); } }} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full mx-4">
            <div className="p-6 border-b border-gray-100"><h2 className="text-xl font-bold text-gray-900">Edit Contact</h2></div>
            <div className="p-6 space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Name</label><input type="text" value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label><input type="tel" value={editData.phone_number} onChange={(e) => setEditData({ ...editData, phone_number: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-2">Email</label><input type="email" value={editData.email} onChange={(e) => setEditData({ ...editData, email: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" /></div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={() => { setEditModalOpen(false); setSelectedContact(null); }} disabled={editLoading} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50">Cancel</button>
              <button onClick={handleUpdateContact} disabled={editLoading || !editData.name.trim()} className="px-4 py-2 text-sm font-medium text-white bg-[#0059CF] hover:bg-[#004ab3] rounded-lg transition disabled:opacity-50 flex items-center gap-2">
                {editLoading && <Loader2 className="animate-spin" size={16} />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
