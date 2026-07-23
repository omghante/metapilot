"use client";

import { Agency } from "@/types";
import { MoreVertical, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";

interface AgenciesTableProps {
  agencies: Agency[];
  isLoading: boolean;
  onSuspend: (id: string) => Promise<void>;
  onActivate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function AgenciesTable({
  agencies,
  isLoading,
  onSuspend,
  onActivate,
  onDelete
}: AgenciesTableProps) {
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleAction = async (id: string, action: () => Promise<void>) => {
    setActionLoading(id);
    try {
      await action();
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-64 flex items-center justify-center text-gray-400">
        Loading agencies...
      </div>
    );
  }

  if (agencies.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center text-gray-400 bg-white rounded-lg border border-gray-100">
        No agencies found. Create one to get started.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold tracking-wider">
          <tr>
            <th className="px-6 py-4">Agency Name</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Plan</th>
            <th className="px-6 py-4">Created At</th>
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {agencies.map((agency) => (
            <tr key={agency.id} className="hover:bg-gray-50/50 transition">
              <td className="px-6 py-4">
                <div className="font-medium text-gray-900">{agency.name}</div>
                {agency.website_url && (
                  <div className="text-xs text-blue-500">{agency.website_url}</div>
                )}
              </td>
              <td className="px-6 py-4">
                {agency.is_suspended ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Suspended
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Active
                  </span>
                )}
              </td>
              <td className="px-6 py-4 text-sm text-gray-600">
                {agency.plan_type}
              </td>
              <td className="px-6 py-4 text-sm text-gray-500">
                {new Date(agency.created_at).toLocaleDateString()}
              </td>
              <td className="px-6 py-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  {actionLoading === agency.id ? (
                    <span className="text-xs text-gray-400">Processing...</span>
                  ) : (
                    <>
                      {agency.is_suspended ? (
                        <button
                          onClick={() => handleAction(agency.id, () => onActivate(agency.id))}
                          className="p-2 text-emerald-600 bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 rounded-xl transition"
                          title="Activate Agency"
                        >
                          <ShieldCheck size={18} />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleAction(agency.id, () => onSuspend(agency.id))}
                          className="p-2 text-amber-600 bg-amber-50 border border-amber-100 hover:bg-amber-100 rounded-xl transition"
                          title="Suspend Agency"
                        >
                          <ShieldAlert size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this agency? This action cannot be undone.')) {
                            handleAction(agency.id, () => onDelete(agency.id));
                          }
                        }}
                        className="p-2 text-red-600 bg-red-50 border border-red-100 hover:bg-red-100 rounded-xl transition"
                        title="Delete Agency"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
