import api from '@/lib/api';
import { logger } from '@/lib/utils/logger';
import { Contact, ContactImport, PaginatedResponse } from '@/types';

export const contactsService = {
  // Get all contacts (filtered by tenant automatically, or by tenant_id for agency admins)
  getContacts: async (page = 1, tenantId?: string, pageSize?: number, search?: string): Promise<PaginatedResponse<Contact>> => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (tenantId) params.append('tenant_id', tenantId);
      if (pageSize) params.append('page_size', String(pageSize));
      if (search) params.append('search', search);
      const response = await api.get(`/contacts/?${params}`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch contacts', error);
      throw error;
    }
  },

  // Get single contact
  getContact: async (id: string): Promise<Contact> => {
    try {
      const response = await api.get(`/contacts/${id}/`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch contact ${id}`, error);
      throw error;
    }
  },

  // Create contact
  createContact: async (data: Partial<Contact>): Promise<Contact> => {
    const response = await api.post('/contacts/', data);
    return response.data;
  },

  // Update contact
  updateContact: async (id: string, data: Partial<Contact>): Promise<Contact> => {
    const response = await api.patch(`/contacts/${id}/`, data);
    return response.data;
  },

  // Delete contact
  deleteContact: async (id: string): Promise<void> => {
    await api.delete(`/contacts/${id}/`);
  },

  // Bulk delete contacts
  bulkDeleteContacts: async (ids: string[]): Promise<{ message: string; deleted_count: number }> => {
    const response = await api.post('/contacts/bulk-delete/', { ids });
    return response.data;
  },

  // Bulk import contacts - converts to CSV and uploads as file
  importContacts: async (contacts: Partial<Contact>[], tags?: string[], tenantId?: string, name?: string): Promise<any> => {
    // Convert contacts array to CSV content
    const csvHeader = 'name,phone,email';
    const csvRows = contacts.map(c =>
      `"${(c.name || '').replace(/"/g, '""')}","${(c.phone_number || '').replace(/"/g, '""')}","${(c.email || '').replace(/"/g, '""')}"`
    );
    const csvContent = [csvHeader, ...csvRows].join('\n');

    // Create a File from the CSV content
    const csvBlob = new Blob([csvContent], { type: 'text/csv' });
    const csvFile = new File([csvBlob], 'contacts.csv', { type: 'text/csv' });

    // Create FormData for file upload
    const formData = new FormData();
    formData.append('file', csvFile);
    if (tags && tags.length > 0) {
      formData.append('tags', JSON.stringify(tags));
    }
    if (tenantId) {
      formData.append('tenant_id', tenantId);
    }
    if (name) {
      formData.append('name', name);
    }

    // Send as multipart/form-data
    const response = await api.post('/contacts/import/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Upload CSV file directly
  uploadContactsCSV: async (file: File, tags?: string[], tenantId?: string, name?: string): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    if (tags && tags.length > 0) {
      formData.append('tags', JSON.stringify(tags));
    }
    if (tenantId) {
      formData.append('tenant_id', tenantId);
    }
    if (name) {
      formData.append('name', name);
    }

    const response = await api.post('/contacts/import/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get all contact imports (filtered by tenant_id for agency admins)
  getContactImports: async (page = 1, tenantId?: string): Promise<PaginatedResponse<ContactImport>> => {
    const params = new URLSearchParams({ page: String(page) });
    if (tenantId) params.append('tenant_id', tenantId);
    const response = await api.get(`/contact-imports/?${params}`);
    return response.data;
  },

  // Get single contact import
  getContactImport: async (id: string): Promise<ContactImport> => {
    const response = await api.get(`/contact-imports/${id}/`);
    return response.data;
  },

  // Delete contact import record
  deleteContactImport: async (id: string, deleteContacts?: boolean): Promise<{ message: string; import_id: string; contacts_deleted: number }> => {
    const params = deleteContacts ? '?delete_contacts=true' : '';
    const response = await api.delete(`/contact-imports/${id}/${params}`);
    return response.data;
  }
};

