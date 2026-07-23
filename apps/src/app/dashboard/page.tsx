"use client";

import { useAuth } from "@/context/auth";
import {
  Users,
  MessageSquare,
  Send,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  Zap,
  Settings,
  TrendingUp,
  Building2,
  UserCheck,
  RefreshCw
} from "lucide-react";
import { logger } from "@/lib/utils/logger";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import {
  dashboardService,
  SuperAdminDashboardResponse,
  DUMMY_DASHBOARD_DATA,
  RecentActivity,
  tenantDashboardService,
  TenantDashboardResponse
} from "@/services/dashboard";
import MessageTrafficChart from "@/components/dashboard/MessageTrafficChart";
import { agencyClientsService, clientsService } from "@/services/clients";
import { agenciesService } from "@/services/agencies";
import { campaignsService } from "@/services/campaigns";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { Agency, Tenant } from "@/types";

// Color palette matching landing page theme
const COLORS = {
  primary: '#0059CF',
  primaryDark: '#004bb3',
  dark: '#0F172A',
  text: '#475569',
  lightText: '#94A3B8',
  border: '#E5E7EB',
  lightBg: '#F8F8F8',
  white: '#FFFFFF',
};

// Chart colors for pie chart
const CHART_COLORS = ['#0059CF', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899'];

// Add Skeleton Chart component
const SkeletonChart = () => (
  <div className="w-full h-full flex items-center justify-center bg-gray-50/50 rounded-xl animate-pulse">
    <Loader2 className="w-8 h-8 text-gray-300" />
  </div>
);

// Custom Tooltip for Charts
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-xl text-xs">
        <p className="font-bold text-gray-900 mb-1">{payload[0].name}</p>
        <p className="text-[#0059CF] font-medium">
          {payload[0].value !== undefined ? payload[0].value : payload[0].payload.messages}
          {payload[0].dataKey === 'messages' ? ' Messages' : ''}
        </p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user, isSuperAdmin, isAgencyAdmin, isTenantAdmin } = useAuth();
  const [dashboardData, setDashboardData] = useState<SuperAdminDashboardResponse | null>(null);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [clients, setClients] = useState<Tenant[]>([]);
  const [topClients, setTopClients] = useState<{ name: string; messages: number }[]>([]);

  const [isRealData, setIsRealData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Prevent chart dimension issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Agency admin state
  const [agencyStats, setAgencyStats] = useState<{
    totalClients: number;
    messagesTotal: number;
    activeCampaigns: number;
    totalCampaigns: number;
    clients: Array<{ id: string; name: string; campaignsCount: number; messagesCount: number; status: string }>;
    recentCampaigns: Array<{ id: string; name: string; clientName: string; status: string; messagesCount: number }>;
  }>({
    totalClients: 0,
    messagesTotal: 0,
    activeCampaigns: 0,
    totalCampaigns: 0,
    clients: [],
    recentCampaigns: []
  });

  // Tenant dashboard state
  const [tenantDashboard, setTenantDashboard] = useState<TenantDashboardResponse | null>(null);

  const fetchDashboardData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      if (isSuperAdmin) {
        // Fetch dashboard overview
        const { data, isReal } = await dashboardService.getStatsWithFallback();
        setDashboardData(data);
        setIsRealData(isReal);

        // Fetch Agencies (for Agency Client Distribution)
        try {
          const agenciesRes = await agenciesService.getAgencies(1);
          setAgencies(agenciesRes.results || []);
        } catch (e) { logger.error("Failed to fetch agencies", e); }

        // Fetch Clients (for Client Campaign Distribution & Message Volume)
        try {
          const clientsRes = await clientsService.getClients(1);
          const clientsList = clientsRes.results || [];
          setClients(clientsList);

          // Fetch Message Volume for Top 5 Clients (to avoid N+1 for all)
          // Sort by campaigns_count as a proxy for activity
          const top5Clients = [...clientsList]
            .sort((a, b) => Number(b.campaigns_count || 0) - Number(a.campaigns_count || 0))
            .slice(0, 5);

          const clientsWithMessages = await Promise.all(top5Clients.map(async (client) => {
            let msgs = 0;
            try {
              const stats = await clientsService.getClientStats(client.id);
              if (stats) {
                msgs = stats.messages_used || 0;
              }
            } catch (e) {
              logger.warn(`Failed to fetch stats for client ${client.id}`, e);
            }
            return { name: client.name, messages: msgs };
          }));

          setTopClients(clientsWithMessages);

        } catch (e) { logger.error("Failed to fetch clients", e); }

      } else if (isAgencyAdmin) {
        const clientsRes = await agencyClientsService.getClients();
        const clients = clientsRes.results || clientsRes || [];

        let activeCampaigns = 0;
        let messagesTotal = 0;
        let totalCampaigns = 0;
        const clientsWithStats: Array<{ id: string; name: string; campaignsCount: number; messagesCount: number; status: string }> = [];
        const allCampaigns: Array<{ id: string; name: string; clientName: string; status: string; messagesCount: number; createdAt: string }> = [];

        for (const client of clients) {
          let clientCampaignsCount = 0;
          let clientMessagesCount = 0;

          try {
            const campaignsData = await campaignsService.getCampaigns(1, client.id);
            const campaigns = campaignsData.results || campaignsData || [];
            clientCampaignsCount = campaigns.length;
            totalCampaigns += campaigns.length;

            activeCampaigns += campaigns.filter((c: any) => {
              const status = (c.display_status || c.status || '').toLowerCase();
              return status === 'active' || status === 'ongoing' || status === 'scheduled' || status === 'pending';
            }).length;

            for (const campaign of campaigns) {
              let campaignMessagesCount = 0;
              try {
                const messages: any = await campaignsService.getCampaignMessages(campaign.id, client.id);
                const messagesList = Array.isArray(messages) ? messages : messages?.results || [];
                campaignMessagesCount = messagesList.length;
                messagesTotal += campaignMessagesCount;
                clientMessagesCount += campaignMessagesCount;
              } catch {
                // Ignore
              }

              allCampaigns.push({
                id: campaign.id,
                name: campaign.name,
                clientName: client.name,
                status: (campaign as any).display_status || campaign.status || 'unknown',
                messagesCount: campaignMessagesCount,
                createdAt: campaign.created_at || ''
              });
            }
          } catch {
            // Ignore
          }

          clientsWithStats.push({
            id: client.id,
            name: client.name,
            campaignsCount: clientCampaignsCount,
            messagesCount: clientMessagesCount,
            status: client.status || 'active'
          });
        }

        // Sort campaigns by date (most recent first)
        allCampaigns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        setAgencyStats({
          totalClients: clients.length,
          messagesTotal,
          activeCampaigns,
          totalCampaigns,
          clients: clientsWithStats,
          recentCampaigns: allCampaigns.slice(0, 5).map(c => ({
            id: c.id,
            name: c.name,
            clientName: c.clientName,
            status: c.status,
            messagesCount: c.messagesCount
          }))
        });
      } else if (isTenantAdmin || user?.role === 'TENANT_USER') {
        // Fetch tenant dashboard for tenant users
        const data = await tenantDashboardService.getMyDashboard();
        setTenantDashboard(data);
      }
    } catch (err: unknown) {
      logger.error('Failed to fetch dashboard:', err);
      if (isSuperAdmin) {
        setDashboardData(DUMMY_DASHBOARD_DATA);
        setIsRealData(false);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isSuperAdmin, isAgencyAdmin, isTenantAdmin, user?.role]);

  useEffect(() => {
    fetchDashboardData();
    if (isSuperAdmin || isAgencyAdmin || isTenantAdmin) {
      const interval = setInterval(() => fetchDashboardData(true), 30000);
      return () => clearInterval(interval);
    }
  }, [fetchDashboardData, isSuperAdmin, isAgencyAdmin, isTenantAdmin]);

  const handleRefresh = () => fetchDashboardData(true);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#0059CF]" />
          <p className="text-[#475569] font-heading text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // ============================================
  // SUPER ADMIN DASHBOARD
  // ============================================
  if (isSuperAdmin && dashboardData) {
    const { overview, today, clients_by_plan, recent_activity } = dashboardData;

    // Chart Data Preparation
    const agencyClientData = agencies.slice(0, 10).map((agency: Agency) => ({
      name: agency.name,
      value: agency.client_count || 0
    })).filter((d: { value: number }) => d.value > 0);

    const clientCampaignData = clients
      .filter(c => Number(c.campaigns_count || 0) > 0)
      .sort((a, b) => Number(b.campaigns_count || 0) - Number(a.campaigns_count || 0))
      .slice(0, 10)
      .map((client: Tenant) => ({
        name: client.name,
        value: Number(client.campaigns_count || 0)
      }));

    // Top 5 clients for Bar Chart (using stats we fetched)
    const clientMessageData = topClients.map((client) => ({
      name: client.name,
      messages: Number(client.messages || 0)
    }));

    const activeAgenciesPercent = overview.total_agencies > 0
      ? Math.round((overview.active_agencies / overview.total_agencies) * 100)
      : 0;
    const activeClientsPercent = overview.total_clients > 0
      ? Math.round((overview.active_clients / overview.total_clients) * 100)
      : 0;

    return (
      <div className="space-y-6 pb-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="font-heading text-2xl font-bold text-[#0F172A]">Platform Intelligence</h1>
              {!isRealData && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-md uppercase tracking-wider">
                  Simulation
                </span>
              )}
            </div>
            <p className="text-[#64748B] text-sm">Real-time oversight of your global agency network</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="group flex items-center gap-2 px-4 py-2 bg-white border border-[#E2E8F0] text-[#475569] rounded-xl hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 active:scale-95 transition-all text-sm font-semibold disabled:opacity-70 disabled:scale-100 disabled:cursor-wait"
            >
              <RefreshCw
                size={16}
                className={`transition-all ${refreshing ? 'animate-spin text-[#0059CF]' : 'text-slate-400 group-hover:text-[#0059CF]'}`}
              />
              <span className={refreshing ? 'text-[#0059CF]' : ''}>
                {refreshing ? 'Syncing...' : 'Synchronize'}
              </span>
            </button>
          </div>
        </div>

        {/* Core Metrics Grid - Premium Redesign */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Total Agencies"
            value={overview.total_agencies}
            subValue={`${overview.active_agencies} Operational`}
            percent={activeAgenciesPercent}
            color="blue"
            icon={Building2}
          />
          <MetricCard
            label="Active Clients"
            value={overview.total_clients}
            subValue={`${overview.active_clients} Subscribed`}
            percent={activeClientsPercent}
            color="purple"
            icon={Users}
          />
          <MetricCard
            label="Global Users"
            value={overview.total_users.toLocaleString()}
            subValue={`${overview.active_users.toLocaleString()} Online`}
            color="emerald"
            icon={UserCheck}
          />
          <MetricCard
            label="Integrations"
            value={overview.total_api_configs}
            subValue="All Gateways Healthy"
            color="amber"
            icon={Zap}
          />
        </div>



        {/* Peak Time Analysis */}
        <MessageTrafficChart />

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Agency Client Distribution */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
            <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-2">Agency Client Distribution</h3>
            <div className="flex-1 min-h-[300px] w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={agencyClientData}
                      cx="50%"
                      cy="45%"
                      innerRadius={0}
                      outerRadius={90}
                      paddingAngle={0}
                      dataKey="value"
                      startAngle={90}
                      endAngle={-270}
                    >
                      {agencyClientData.map((entry: { name: string; value: number }, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                      wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : <SkeletonChart />}
            </div>
          </div>

          {/* Client Campaign Volume */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
            <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-2">Campaigns per Client</h3>
            <div className="flex-1 min-h-[300px] w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={clientCampaignData}
                      cx="50%"
                      cy="45%"
                      innerRadius={0}
                      outerRadius={90}
                      paddingAngle={0}
                      dataKey="value"
                      startAngle={90}
                      endAngle={-270}
                    >
                      {clientCampaignData.map((entry: { name: string; value: number }, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                      wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : <SkeletonChart />}
            </div>
          </div>

          {/* Message Volume Bar Chart */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
            <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-6">Message Volume (Top Clients)</h3>
            <div className="flex-1 min-h-[300px] w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={clientMessageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      height={30}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value: number) => value >= 1000 ? `${value / 1000}k` : `${value}`}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar
                      dataKey="messages"
                      fill="#0059CF"
                      radius={[4, 4, 0, 0]}
                      barSize={40}
                    >
                      {clientMessageData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#0059CF' : '#3B82F6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <SkeletonChart />}
            </div>
          </div>
        </div>


        {recent_activity.length === 0 && (
          <div className="col-span-full text-center py-12 text-[#94A3B8]">
            <p className="text-sm">Monitoring channel is currently idle...</p>
          </div>
        )}

      </div>
    );
  }

  // Helper Components
  function MetricCard({ icon: Icon, label, value, subValue, percent, color }: any) {
    const colors: any = {
      blue: 'text-blue-600 bg-blue-50 border-blue-100',
      purple: 'text-purple-600 bg-purple-50 border-purple-100',
      emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      amber: 'text-amber-600 bg-amber-50 border-amber-100',
    };

    return (
      <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-blue-500/20 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          {Icon && (
            <div className={`p-2.5 rounded-xl border ${colors[color]}`}>
              <Icon size={20} />
            </div>
          )}
          {percent !== undefined && (
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
              {percent}% Efficiency
            </span>
          )}
        </div>
        <div className="space-y-1">
          <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">{label}</p>
          <p className="text-2xl font-bold text-[#0F172A] font-heading">{value}</p>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[10px] font-medium text-[#94A3B8]">{subValue}</p>
          {percent !== undefined && (
            <div className="w-16 h-1 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${percent}%` }} />
            </div>
          )}
        </div>
      </div>
    );
  }

  function StatusComponent({ label, status, info }: any) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping opacity-75" />
          </div>
          <span className="text-xs font-bold text-[#475569]">{label}</span>
        </div>
        <span className="text-[10px] font-medium text-[#94A3B8]">{info}</span>
      </div>
    );
  }

  function EnhancedActivityItem({ activity }: { activity: RecentActivity }) {
    const getActionMeta = (action: string) => {
      const a = action.toLowerCase();
      if (a.includes('created')) return { icon: Zap, color: 'text-emerald-600', bg: 'bg-emerald-50' };
      if (a.includes('suspended')) return { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' };
      if (a.includes('activated')) return { icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' };
      return { icon: Activity, color: 'text-gray-500', bg: 'bg-gray-50' };
    };

    const { icon: ActionIcon, color, bg } = getActionMeta(activity.action);
    const time = (ts: string) => {
      const d = new Date(ts);
      return isNaN(d.getTime()) ? 'Recently' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
      <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-[#F8FAFC] transition-colors border border-transparent hover:border-gray-100 group">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-0.5">
            <p className="text-[11px] font-bold text-[#0F172A] truncate capitalize">
              {activity.action.split('.').pop()?.replace(/_/g, ' ')}
            </p>
            <span className="text-[10px] text-[#94A3B8] font-medium">{time(activity.timestamp)}</span>
          </div>
          <p className="text-[10px] text-[#64748B] truncate">
            {activity.tenant || activity.agency || activity.performed_by}
          </p>
        </div>
      </div>
    );
  }


  // ============================================
  // AGENCY ADMIN DASHBOARD
  // ============================================
  if (isAgencyAdmin) {
    const getStatusColor = (status: string) => {
      const s = status.toLowerCase();
      if (s === 'active' || s === 'ongoing') return 'bg-emerald-100 text-emerald-700';
      if (s === 'scheduled' || s === 'pending') return 'bg-blue-100 text-blue-700';
      if (s === 'completed') return 'bg-gray-100 text-gray-700';
      if (s === 'failed' || s === 'cancelled') return 'bg-red-100 text-red-700';
      return 'bg-gray-100 text-gray-600';
    };

    const getStatusLabel = (status: string) => {
      const s = status.toLowerCase();
      if (s === 'ongoing') return 'Ongoing';
      if (s === 'active') return 'Active';
      if (s === 'scheduled') return 'Scheduled';
      if (s === 'pending') return 'Pending';
      if (s === 'completed') return 'Completed';
      if (s === 'failed') return 'Failed';
      if (s === 'cancelled') return 'Cancelled';
      return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    };

    // Prepare chart data for Agency Admin
    const clientCampaignChartData = agencyStats.clients
      .filter(c => c.campaignsCount > 0)
      .slice(0, 5)
      .map(client => ({
        name: client.name,
        value: client.campaignsCount
      }));

    const clientMessagesChartData = agencyStats.clients
      .filter(c => c.messagesCount > 0)
      .slice(0, 5)
      .map(client => ({
        name: client.name,
        messages: client.messagesCount
      }));

    const activeClientsPercent = agencyStats.totalClients > 0
      ? Math.round((agencyStats.clients.filter(c => c.status === 'active').length / agencyStats.totalClients) * 100)
      : 0;

    const activeCampaignsPercent = agencyStats.totalCampaigns > 0
      ? Math.round((agencyStats.activeCampaigns / agencyStats.totalCampaigns) * 100)
      : 0;

    return (
      <div className="space-y-6 pb-8">
        {/* Header Section */}
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">Agency Dashboard</h1>
          <p className="text-[#64748B] text-sm">Welcome back, {user?.first_name || 'Admin'}. Here's your agency overview.</p>
        </div>

        {/* Core Metrics Grid - Premium Redesign */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Clients */}
          <div className="group bg-gradient-to-br from-blue-600 to-blue-700 p-5 rounded-2xl transition-all duration-300 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl bg-white/20">
                <Users size={20} />
              </div>
              <span className="text-[10px] font-bold bg-white/20 px-2 py-1 rounded-lg">
                {activeClientsPercent}% Active
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-blue-100 text-[10px] uppercase font-bold tracking-widest">Total Clients</p>
              <p className="text-2xl font-bold font-heading">{agencyStats.totalClients}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[10px] font-medium text-blue-100">{agencyStats.clients.filter(c => c.status === 'active').length} Online</p>
              <div className="w-16 h-1 bg-white/30 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full" style={{ width: `${activeClientsPercent}%` }} />
              </div>
            </div>
          </div>

          {/* Total Campaigns */}
          <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-emerald-500/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl border text-emerald-600 bg-emerald-50 border-emerald-100">
                <Send size={20} />
              </div>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
                {agencyStats.activeCampaigns} Active
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Total Campaigns</p>
              <p className="text-2xl font-bold text-[#0F172A] font-heading">{agencyStats.totalCampaigns}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[10px] font-medium text-[#94A3B8]">{activeCampaignsPercent}% Efficiency</p>
              <div className="w-16 h-1 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${activeCampaignsPercent}%` }} />
              </div>
            </div>
          </div>

          {/* Messages Sent */}
          <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-purple-500/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl border text-purple-600 bg-purple-50 border-purple-100">
                <MessageSquare size={20} />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Messages Sent</p>
              <p className="text-2xl font-bold text-[#0F172A] font-heading">{agencyStats.messagesTotal.toLocaleString()}</p>
            </div>
            <div className="mt-4">
              <p className="text-[10px] font-medium text-[#94A3B8]">Across all clients</p>
            </div>
          </div>

          {/* Delivery Rate */}
          <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-amber-500/20 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl border text-amber-600 bg-amber-50 border-amber-100">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Delivery Rate</p>
              <p className="text-2xl font-bold text-[#0F172A] font-heading">--</p>
            </div>
            <div className="mt-4">
              <p className="text-[10px] font-medium text-[#94A3B8]">Coming soon</p>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Campaigns per Client Chart */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
            <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-2">Campaigns per Client</h3>
            <div className="flex-1 min-h-[280px] w-full">
              {mounted && clientCampaignChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={clientCampaignChartData}
                      cx="50%"
                      cy="45%"
                      innerRadius={0}
                      outerRadius={90}
                      paddingAngle={0}
                      dataKey="value"
                      startAngle={90}
                      endAngle={-270}
                    >
                      {clientCampaignChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                      wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <div className="text-center">
                    <Send className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 font-medium">No campaign data yet</p>
                    <p className="text-slate-400 text-sm">Create campaigns for your clients</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Messages per Client Chart */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
            <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-6">Message Volume by Client</h3>
            <div className="flex-1 min-h-[280px] w-full">
              {mounted && clientMessagesChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={clientMessagesChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      height={30}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value: number) => value >= 1000 ? `${value / 1000}k` : `${value}`}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar
                      dataKey="messages"
                      fill="#0059CF"
                      radius={[4, 4, 0, 0]}
                      barSize={40}
                    >
                      {clientMessagesChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#0059CF' : '#3B82F6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <div className="text-center">
                    <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 font-medium">No message data yet</p>
                    <p className="text-slate-400 text-sm">Send messages to see stats</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Your Clients */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Users size={16} className="text-[#0059CF]" />
                Your Clients
              </h3>
              <Link href="/dashboard/my-clients" className="text-xs text-[#0059CF] hover:text-[#004ab3] font-semibold transition">
                View All →
              </Link>
            </div>
            {agencyStats.clients.length > 0 ? (
              <div className="space-y-2">
                {agencyStats.clients.slice(0, 5).map((client, index) => (
                  <Link
                    key={client.id}
                    href={`/dashboard/my-clients/${client.id}`}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-[#F8FAFC] transition-all group border border-transparent hover:border-gray-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-semibold text-sm" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}>
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-[#0F172A] text-sm group-hover:text-[#0059CF] transition">{client.name}</p>
                        <p className="text-[10px] text-[#94A3B8]">{client.campaignsCount} campaigns • {client.messagesCount} messages</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${client.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
                      {client.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Users size={28} className="text-gray-300" />
                </div>
                <p className="text-gray-900 font-medium">No clients yet</p>
                <p className="text-gray-400 text-sm mt-1">Add your first client to get started</p>
                <Link href="/dashboard/my-clients" className="inline-flex items-center gap-1 text-[#0059CF] text-sm font-semibold mt-4 hover:underline">
                  Add Client →
                </Link>
              </div>
            )}
          </div>

          {/* Recent Campaigns */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Send size={16} className="text-emerald-600" />
                Recent Campaigns
              </h3>
            </div>
            {agencyStats.recentCampaigns.length > 0 ? (
              <div className="space-y-2">
                {agencyStats.recentCampaigns.map((campaign, index) => (
                  <div
                    key={campaign.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center shadow-sm">
                        <Send size={16} className="text-[#0059CF]" />
                      </div>
                      <div>
                        <p className="font-medium text-[#0F172A] text-sm">{campaign.name}</p>
                        <p className="text-[10px] text-[#94A3B8]">{campaign.clientName} • {campaign.messagesCount} messages</p>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-lg font-bold ${getStatusColor(campaign.status)}`}>
                      {getStatusLabel(campaign.status)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Send size={28} className="text-gray-300" />
                </div>
                <p className="text-gray-900 font-medium">No campaigns yet</p>
                <p className="text-gray-400 text-sm mt-1">Create campaigns for your clients</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // TENANT ADMIN / USER DASHBOARD
  // ============================================

  // Message stats for charts
  const messageStatusData = [
    { name: 'Sent', value: tenantDashboard?.messages.sent || 0, color: '#10B981' },
    { name: 'Pending', value: tenantDashboard?.messages.pending || 0, color: '#F59E0B' },
    { name: 'Failed', value: tenantDashboard?.messages.failed || 0, color: '#EF4444' },
    { name: 'Delivered', value: tenantDashboard?.messages.delivered || 0, color: '#6B7280' },
  ];

  const campaignStatusData = [
    { name: 'Active', value: tenantDashboard?.campaigns.active || 0, color: '#10B981' },
    { name: 'Scheduled', value: tenantDashboard?.campaigns.scheduled || 0, color: '#3B82F6' },
    { name: 'Draft', value: tenantDashboard?.campaigns.draft || 0, color: '#6B7280' },
    { name: 'Completed', value: tenantDashboard?.campaigns.completed || 0, color: '#8B5CF6' },
  ];

  const hasMessageData = messageStatusData.some(d => d.value > 0);
  const hasCampaignData = campaignStatusData.some(d => d.value > 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">Dashboard</h1>
          <p className="text-[#64748B] text-sm">Welcome back, {user?.first_name || 'User'}. Here's your analytics overview.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="group flex items-center gap-2 px-4 py-2 bg-white border border-[#E2E8F0] text-[#475569] rounded-xl hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 active:scale-95 transition-all text-sm font-semibold disabled:opacity-70 disabled:scale-100 disabled:cursor-wait"
        >
          <RefreshCw
            size={16}
            className={`transition-all ${refreshing ? 'animate-spin text-[#0059CF]' : 'text-slate-400 group-hover:text-[#0059CF]'}`}
          />
          <span className={refreshing ? 'text-[#0059CF]' : ''}>
            {refreshing ? 'Syncing...' : 'Synchronize'}
          </span>
        </button>
      </div>

      {/* Core Metrics - 4 Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Messages */}
        <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-blue-500/20 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 rounded-xl border text-blue-600 bg-blue-50 border-blue-100">
              <MessageSquare size={20} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Total Messages</p>
            <p className="text-2xl font-bold text-[#0F172A] font-heading">{tenantDashboard?.messages.total.toLocaleString() || 0}</p>
          </div>
        </div>

        {/* Delivered */}
        <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-emerald-500/20 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 rounded-xl border text-emerald-600 bg-emerald-50 border-emerald-100">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Delivered</p>
            <p className="text-2xl font-bold text-[#0F172A] font-heading">{tenantDashboard?.messages.sent.toLocaleString() || 0}</p>
          </div>
        </div>

        {/* Total Campaigns */}
        <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-purple-500/20 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 rounded-xl border text-purple-600 bg-purple-50 border-purple-100">
              <Send size={20} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Campaigns</p>
            <p className="text-2xl font-bold text-[#0F172A] font-heading">{tenantDashboard?.campaigns.total.toLocaleString() || 0}</p>
          </div>
        </div>

        {/* Failed */}
        <div className="group bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-red-500/20 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 rounded-xl border text-red-600 bg-red-50 border-red-100">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-widest">Failed</p>
            <p className="text-2xl font-bold text-[#0F172A] font-heading">{tenantDashboard?.messages.failed.toLocaleString() || 0}</p>
          </div>
        </div>
      </div>

      {/* Charts Row 1 - Pie Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Message Status Distribution Pie */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
          <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-2">Message Analytics</h3>
          <div className="flex-1 min-h-[280px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={messageStatusData}
                    cx="50%"
                    cy="45%"
                    innerRadius={0}
                    outerRadius={90}
                    paddingAngle={0}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {messageStatusData.map((entry, index) => (
                      <Cell key={`msg-cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    layout="horizontal"
                    verticalAlign="bottom"
                    align="center"
                    wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : <SkeletonChart />}
          </div>
        </div>

        {/* Campaign Status Distribution Pie */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
          <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-2">Campaign Analytics</h3>
          <div className="flex-1 min-h-[280px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={campaignStatusData}
                    cx="50%"
                    cy="45%"
                    innerRadius={0}
                    outerRadius={90}
                    paddingAngle={0}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {campaignStatusData.map((entry, index) => (
                      <Cell key={`camp-cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    layout="horizontal"
                    verticalAlign="bottom"
                    align="center"
                    wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : <SkeletonChart />}
          </div>
        </div>
      </div>

      {/* Charts Row 2 - Bar Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Message Status Bar Chart */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
          <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-6">Messages by Status</h3>
          <div className="flex-1 min-h-[280px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={messageStatusData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    height={30}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => value >= 1000 ? `${value / 1000}k` : `${value}`}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" name="Messages" radius={[4, 4, 0, 0]} barSize={40}>
                    {messageStatusData.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <SkeletonChart />}
          </div>
        </div>

        {/* Message Trend Bar Chart */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col">
          <h3 className="font-heading font-bold text-[#0F172A] text-sm mb-6">Message Trend (Last 7 Days)</h3>
          <div className="flex-1 min-h-[280px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={tenantDashboard?.message_trend || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => {
                      try {
                        return new Date(value).toLocaleDateString('en-US', { weekday: 'short' });
                      } catch {
                        return value;
                      }
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => value >= 1000 ? `${value / 1000}k` : `${value}`}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    labelFormatter={(value) => {
                      try {
                        return new Date(value).toLocaleDateString();
                      } catch {
                        return value;
                      }
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Messages"
                    fill="#0059CF"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                  >
                    {(tenantDashboard?.message_trend || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#0059CF' : '#3B82F6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <SkeletonChart />}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTS
// ============================================

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: 'blue' | 'purple' | 'emerald' | 'amber';
}) {
  const colorClasses = {
    blue: 'bg-[#0059CF]/10 text-[#0059CF] border-blue-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };

  return (
    <div className="group bg-white p-4 rounded-xl border border-[#E5E7EB] transition-all duration-300 cursor-pointer relative overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg border ${colorClasses[color]}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="text-[#475569] text-xs font-medium mb-0.5">{label}</p>
      <p className="text-xl font-bold text-[#0F172A] font-heading">{value}</p>
    </div>
  );
}

function QuickActionCard({ title, description, href, icon: Icon, color }: {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
  color: 'blue' | 'purple' | 'emerald' | 'amber';
}) {
  const colorClasses = {
    blue: 'bg-[#0059CF] text-white',
    purple: 'bg-purple-600 text-white',
    emerald: 'bg-emerald-600 text-white',
    amber: 'bg-amber-600 text-white',
  };

  return (
    <Link
      href={href}
      className="group bg-white p-4 rounded-xl border border-[#E5E7EB] hover:border-[#0059CF]/20 transition-all duration-300 relative overflow-hidden"
    >
      <div className="flex items-start gap-3">
        <div className={`p-2.5 rounded-lg ${colorClasses[color]} group-hover:scale-105 transition-transform`}>
          <Icon size={18} />
        </div>
        <div>
          <h3 className="font-heading font-semibold text-[#0F172A] text-sm group-hover:text-[#0059CF] transition-colors">{title}</h3>
          <p className="text-xs text-[#475569] mt-0.5">{description}</p>
        </div>
      </div>
    </Link>
  );
}

function RecentActivityItem({ activity }: { activity: RecentActivity }) {
  const getActionIcon = (action: string) => {
    if (action.includes('created')) return { icon: Zap, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' };
    if (action.includes('suspended')) return { icon: AlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-100' };
    if (action.includes('activated')) return { icon: CheckCircle, color: 'text-[#0059CF] bg-[#0059CF]/10 border-blue-100' };
    if (action.includes('updated')) return { icon: Settings, color: 'text-purple-600 bg-purple-50 border-purple-100' };
    return { icon: Activity, color: 'text-[#475569] bg-[#F8F8F8] border-[#E5E7EB]' };
  };

  const { icon: ActionIcon, color } = getActionIcon(activity.action);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return 'Unknown';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-[#F8F8F8] transition">
      <div className={`p-1.5 rounded-lg border ${color}`}>
        <ActionIcon size={12} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-[#0F172A]">{activity.action.replace(/\./g, ' ').replace(/_/g, ' ')}</p>
        <p className="text-xs text-[#94A3B8] truncate">
          {activity.tenant && <span>{activity.tenant}</span>}
          {activity.agency && <span className="text-[#94A3B8]"> • {activity.agency}</span>}
        </p>
      </div>
      <span className="text-xs text-[#94A3B8] whitespace-nowrap flex items-center gap-1">
        <Clock size={10} />
        {formatTime(activity.timestamp)}
      </span>
    </div>
  );
}

function SystemStatusItem({ label, status, value }: {
  label: string;
  status: 'healthy' | 'warning' | 'critical';
  value: string;
}) {
  const statusColors = {
    healthy: 'bg-emerald-500',
    warning: 'bg-amber-500',
    critical: 'bg-red-500',
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={`w-1.5 h-1.5 rounded-full ${statusColors[status]} animate-pulse`} />
        <span className="text-xs text-[#475569]">{label}</span>
      </div>
      <span className="text-xs font-medium text-[#0F172A]">{value}</span>
    </div>
  );
}
