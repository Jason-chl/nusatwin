"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Cpu, Users, FileClock, Lock } from "lucide-react";
import { useRole } from "@/components/RoleContext";

interface ModelItem {
  id: string;
  version: string;
  name: string;
  engineType: string;
  description: string;
  isActive: boolean;
  parameters: {
    congestionElasticity: number;
    floodMitigationFactor: number;
    emissionDecayRate: number;
  };
  _count: { runs: number };
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  unit: string;
  active: boolean;
}

interface AuditItem {
  id: string;
  actorName: string;
  action: string;
  target: string;
  status: string;
  detail: string;
  createdAt: string;
}

export default function AdminPage() {
  const { canAdmin } = useRole();
  const [models, setModels] = useState<ModelItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    const [mRes, uRes, aRes] = await Promise.all([
      fetch("/api/admin/models").then((r) => r.json()),
      fetch("/api/admin/users").then((r) => r.json()),
      fetch("/api/admin/audit").then((r) => r.json()),
    ]);
    setModels(mRes.models ?? []);
    setUsers(uRes.users ?? []);
    setLogs(aRes.logs ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const activateModel = async (id: string) => {
    if (!canAdmin) return;
    await fetch("/api/admin/models", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await loadAll();
  };

  const toggleUserRole = async (u: UserItem, nextRole: string) => {
    if (!canAdmin) return;
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, role: nextRole }),
    });
    await loadAll();
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div className="bg-white border border-[#e0e0e0] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
            UC-08 / Tata Kelola Sistem
          </div>
          <h1 className="text-[18px] font-semibold text-[#161616] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0b6e5b]" />
            <span>Panel Admin: Model Simulasi, Pengguna & Audit Log</span>
          </h1>
        </div>

        {!canAdmin && (
          <div className="px-3 py-1.5 bg-[#fff8eb] border border-[#b45309] text-[#b45309] text-[12px] font-mono-tech inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Mode Baca — Ubah peran ke Admin di bilah atas untuk mengubah konfigurasi</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-[13px] font-mono-tech text-[#525252]">
          Memuat data tata kelola...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Models */}
            <section className="bg-white border border-[#e0e0e0] p-4">
              <h2 className="text-[14px] font-semibold text-[#161616] pb-3 mb-3 border-b border-[#e0e0e0] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#0b6e5b]" />
                <span>Versi Model Simulasi</span>
              </h2>
              <div className="space-y-3">
                {models.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 border ${
                      m.isActive
                        ? "border-[#0b6e5b] bg-[#ebf5f2]"
                        : "border-[#e0e0e0] bg-[#fafafa]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono-tech text-[11px] font-semibold px-1.5 py-0.5 bg-[#161616] text-white mr-2">
                          {m.version}
                        </span>
                        <span className="font-semibold text-[13px] text-[#161616]">
                          {m.name}
                        </span>
                      </div>
                      {m.isActive ? (
                        <span className="font-mono-tech text-[11px] font-semibold text-[#0b6e5b]">
                          AKTIF
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAdmin}
                          onClick={() => activateModel(m.id)}
                          className="px-2.5 py-1 text-[11px] bg-[#161616] text-white disabled:bg-[#c6c6c6]"
                        >
                          Aktifkan
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] text-[#525252] mt-1.5">
                      {m.description}
                    </p>
                    <div className="mt-2 text-[11px] font-mono-tech text-[#525252]">
                      Elastisitas Kemacetan: {m.parameters.congestionElasticity} ·
                      Mitigasi Banjir: {m.parameters.floodMitigationFactor} · Dipakai:{" "}
                      {m._count.runs}x
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Users */}
            <section className="bg-white border border-[#e0e0e0] p-4">
              <h2 className="text-[14px] font-semibold text-[#161616] pb-3 mb-3 border-b border-[#e0e0e0] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0b6e5b]" />
                <span>Pengguna & Peran (RBAC)</span>
              </h2>
              <div className="divide-y divide-[#e0e0e0] border border-[#e0e0e0]">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                  >
                    <div>
                      <div className="font-semibold text-[#161616]">{u.name}</div>
                      <div className="font-mono-tech text-[11px] text-[#525252]">
                        {u.email} · {u.unit}
                      </div>
                    </div>
                    <select
                      disabled={!canAdmin}
                      value={u.role}
                      onChange={(e) => toggleUserRole(u, e.target.value)}
                      className="h-8 px-2 bg-[#f4f4f4] border border-[#c6c6c6] font-mono-tech text-[11px] disabled:opacity-60"
                    >
                      <option value="planner">planner</option>
                      <option value="leader">leader</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Audit Logs */}
          <section className="bg-white border border-[#e0e0e0] overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#e0e0e0] flex items-center gap-2">
              <FileClock className="w-4 h-4 text-[#0b6e5b]" />
              <h2 className="text-[14px] font-semibold text-[#161616]">
                Catatan Audit Sistem (Audit Logs)
              </h2>
            </div>
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#f4f4f4] border-b border-[#e0e0e0] font-mono-tech uppercase text-[11px] text-[#525252]">
                <tr>
                  <th className="px-4 py-2.5">Waktu</th>
                  <th className="px-4 py-2.5">Aktor</th>
                  <th className="px-4 py-2.5">Aksi</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#fafafa]">
                    <td className="px-4 py-2 font-mono-tech text-[11px] text-[#525252] whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString("id-ID", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-4 py-2 font-medium">{l.actorName}</td>
                    <td className="px-4 py-2 font-mono-tech text-[11px]">
                      {l.action}
                    </td>
                    <td className="px-4 py-2 font-mono-tech text-[11px]">
                      {l.target}
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-1.5 py-0.5 font-mono-tech text-[10px] uppercase ${
                          l.status === "success"
                            ? "bg-[#ebf5f2] text-[#0b6e5b]"
                            : "bg-[#da1e28] text-white"
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-[#525252]">{l.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
