"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Building2, Send, Search, MessageSquare } from "lucide-react";
import { agencyClientsService } from "@/services/clients";
import { campaignsService } from "@/services/campaigns";
import { Tenant } from "@/types";
import { useAuth } from "@/context/auth";
import { useRouter } from "next/navigation";
import { logger } from "@/lib/utils/logger";

interface ClientWithStats extends Tenant {
  campaignsCount?: number;
  messagesCount?: number;
}

export default function AgencyClientsPage() {
  const { isAgencyAdmin } = useAuth();
  const router = useRouter();

  const [clients, setClients] = useState<ClientWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Protect route - only agency admins
  useEffect(() => {
    if (!isAgencyAdmin) {
      router.push("/dashboard");
    }
  }, [isAgencyAdmin, router]);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await agencyClientsService.getClients();
      const clientsList = data.results || data || [];
      
      // Fetch campaigns for each client to get counts
      const clientsWithStats = await Promise.all(
        clientsList.map(async (client: Tenant) => {
          try {
            const campaignsData = await campaignsService.getCampaigns(1, client.id);
            const campaigns = campaignsData.results || campaignsData || [];
            
            // Count total messages across all campaigns
            let totalMessages = 0;
            for (const campaign of campaigns) {
              try {
                const messages = await campaignsService.getCampaignMessages(campaign.id, client.id);
                const messagesList = Array.isArray(messages) ? messages : (messages as any)?.results || [];
                totalMessages += messagesList.length;
              } catch {
                // Ignore message fetch errors
              }
            }
            
            return {
              ...client,
              campaignsCount: campaigns.length,
              messagesCount: totalMessages
            };
          } catch {
            return { ...client, campaignsCount: 0, messagesCount: 0 };
          }
        })
      );
      
      setClients(clientsWithStats);
    } catch (error) {
      logger.error("Failed to fetch clients", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUSPENDED':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700"><span className="w-1.5 h-1.5 rounded-full bg-red-500" />Suspended</span>;
      case 'PENDING':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />Pending</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span>;
    }
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAgencyAdmin) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">My Clients</h1>
          
        </div>
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 bg-white border border-gray-200 px-4 py-2 rounded-lg">
            <Building2 size={16} className="text-gray-400" />
            <span className="font-medium">{clients.length}</span>
            <span className="text-gray-400">clients</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-blue-600" size={32} />
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 size={24} className="text-gray-400" />
            </div>
            <h3 className="text-base font-medium text-gray-900 mb-1">
              {searchQuery ? 'No clients found' : 'No clients yet'}
            </h3>
            <p className="text-sm text-gray-500">
              {searchQuery ? 'Try a different search term' : 'Contact your administrator to add clients'}
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-center py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Campaigns</th>
                <th className="text-center py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Messages</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredClients.map((client) => (
                <tr
                  key={client.id}
                  onClick={() => router.push(`/dashboard/my-clients/${client.id}`)}
                  className="hover:bg-gray-50/50 cursor-pointer transition-colors group"
                >
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-semibold text-sm uppercase flex-shrink-0">
                        {client.name.substring(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                          {client.name}
                        </p>
                        {client.domain && (
                          <p className="text-xs text-gray-400">{client.domain}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    {getStatusBadge(client.status || 'ACTIVE')}
                  </td>
                  <td className="py-4 px-5 text-center">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700">
                      <Send size={14} className="text-gray-400" />
                      {client.campaignsCount ?? 0}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-center">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700">
                      <MessageSquare size={14} className="text-gray-400" />
                      {client.messagesCount ?? 0}
                    </span>
                  </td>
                  <td className="py-4 px-5">
                    <span className="text-sm text-gray-500">
                      {new Date(client.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/dashboard/my-clients/${client.id}`);
                      }}
                      className="px-4 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
