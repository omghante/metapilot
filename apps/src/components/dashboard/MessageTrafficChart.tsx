"use client";

import { useEffect, useState } from 'react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { dashboardService, DashboardAnalyticsResponse } from '@/services/dashboard';
import { Activity, Clock, TrendingUp } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const TIMEFRAMES = [
    { label: 'Today', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Year', value: 'month' }
] as const;

export default function MessageTrafficChart() {
    const [timeframe, setTimeframe] = useState<'day' | 'week' | 'month'>('week');
    const [data, setData] = useState<DashboardAnalyticsResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const result = await dashboardService.getAnalytics(timeframe);
                setData(result);
            } catch (err) {
                console.error("Failed to fetch analytics", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [timeframe]);

    const formatXAxis = (tickItem: string) => {
        if (!tickItem) return '';
        const date = parseISO(tickItem);
        if (timeframe === 'day') return format(date, 'HH:mm');
        if (timeframe === 'month') return format(date, 'MMM');
        if (timeframe === 'week') return format(date, 'EEE');
        return format(date, 'EEE HH:mm');
    };

    const hasData = data?.data && data.data.length > 0;

    // Calculate specific ticks for Week view (One per day)
    const axisTicks = timeframe === 'week' && hasData
        ? data!.data.reduce((acc: string[], d) => {
            const date = parseISO(d.time);
            const dateStr = format(date, 'yyyy-MM-dd');
            // If this date hasn't been added yet, add this timestamp as a tick
            if (!acc.some(t => format(parseISO(t), 'yyyy-MM-dd') === dateStr)) {
                acc.push(d.time);
            }
            return acc;
        }, [])
        : undefined;

    const peakTimeDisplay = data?.summary.peak_time
        ? format(parseISO(data.summary.peak_time), timeframe === 'day' ? 'h:mm a' : 'EEE, d MMM')
        : '--';

    return (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm mb-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <div>
                    <h3 className="font-heading font-bold text-[#0F172A] text-lg flex items-center gap-2">
                        <Activity className="w-5 h-5 text-[#0059CF]" />
                        Message Traffic Analysis
                    </h3>
                    <p className="text-sm text-[#64748B]">
                        Real-time message volume and peak usage trends
                    </p>
                </div>

                <div className="flex bg-[#F1F5F9] p-1 rounded-lg">
                    {TIMEFRAMES.map((tf) => (
                        <button
                            key={tf.value}
                            onClick={() => setTimeframe(tf.value)}
                            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${timeframe === tf.value
                                    ? 'bg-white text-[#0059CF] shadow-sm'
                                    : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                        >
                            {tf.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Stats Sidebar */}
                <div className="w-full lg:w-64 flex flex-col gap-4">
                    <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="w-4 h-4 text-indigo-600" />
                            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wide">Peak Volume</span>
                        </div>
                        <div className="text-2xl font-bold text-[#0F172A]">
                            {(data?.summary.peak_volume || 0).toLocaleString()}
                        </div>
                        <p className="text-xs text-[#64748B] mt-1">Messages in single interval</p>
                    </div>

                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Clock className="w-4 h-4 text-emerald-600" />
                            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Busiest Time</span>
                        </div>
                        <div className="text-lg font-bold text-[#0F172A]">
                            {peakTimeDisplay}
                        </div>
                        <p className="text-xs text-[#64748B] mt-1">Highest traffic recorded</p>
                    </div>
                </div>

                {/* Main Chart */}
                <div className="flex-1 min-h-[300px]">
                    {loading ? (
                        <div className="h-full w-full flex items-center justify-center bg-slate-50 rounded-xl animate-pulse">
                            <span className="text-slate-400 text-sm">Loading analytics...</span>
                        </div>
                    ) : hasData ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={data.data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0059CF" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#0059CF" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                <XAxis
                                    dataKey="time"
                                    tickFormatter={formatXAxis}
                                    ticks={axisTicks}
                                    tick={{ fontSize: 11, fill: '#64748B' }}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={30}
                                />
                                <YAxis
                                    tick={{ fontSize: 11, fill: '#64748B' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    labelFormatter={(label) => format(parseISO(label), 'PPp')}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="count"
                                    stroke="#0059CF"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorTraffic)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full w-full flex items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            <div className="text-center">
                                <Activity className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                                <p className="text-slate-500 font-medium">No traffic data available</p>
                                <p className="text-slate-400 text-sm">Try selecting a different range</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
