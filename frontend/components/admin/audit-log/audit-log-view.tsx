"use client";

import { useEffect, useMemo, useState } from "react";
import type { AuditLogItem } from "@/types/audit-log";
import type { AppUser } from "@/types/user";
import { addAuditLog, getAuditLogs } from "@/services/audit-log.service";
import { getCurrentUser, getUsers } from "@/services/user.service";
import { toast } from "sonner";
import { AuditLogDetailModal } from "@/components/admin/audit-log/audit-log-detail-modal";
import { AuditLogTable } from "@/components/admin/audit-log/audit-log-table";
import { AuditLogToolbar } from "@/components/admin/audit-log/audit-log-toolbar";

export const AuditLogView = () => {
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState<number | "all">("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [selectedPatientId, setSelectedPatientId] = useState<number | "all">(
    "all",
  );
  const [detailItem, setDetailItem] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    let isActive = true;

    void Promise.all([getAuditLogs(), getUsers()])
      .then(([loadedLogs, loadedUsers]) => {
        if (!isActive) return;
        setAuditLogs(loadedLogs);
        setUsers(loadedUsers);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Audit log sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const patients = useMemo(() => {
    const patientNames = new Map<number, string>();
    for (const log of auditLogs) {
      if (log.patient_id != null && !patientNames.has(log.patient_id)) {
        patientNames.set(
          log.patient_id,
          log.patient_name ?? `Pacient #${log.patient_id}`,
        );
      }
    }
    return Array.from(patientNames, ([id, name]) => ({ id, name }));
  }, [auditLogs]);

  const filteredLogs = useMemo(
    () =>
      auditLogs.filter((log) => {
        if (userFilter !== "all" && log.actor_user_id !== userFilter)
          return false;
        if (actionFilter !== "all" && log.action !== actionFilter) return false;
        if (outcomeFilter !== "all" && log.outcome !== outcomeFilter)
          return false;
        if (selectedPatientId !== "all" && log.patient_id !== selectedPatientId)
          return false;
        if (search) {
          const query = search.toLowerCase();
          const searchableText =
            `${log.actor_name} ${log.resource_type} ${log.patient_name || ""} ${log.action}`.toLowerCase();
          if (!searchableText.includes(query)) return false;
        }
        return true;
      }),
    [
      auditLogs,
      userFilter,
      actionFilter,
      outcomeFilter,
      selectedPatientId,
      search,
    ],
  );

  const handleExport = async () => {
    setActionError(null);
    try {
      const currentUser = await getCurrentUser();
      const exportLog = await addAuditLog({
        actor_user_id: currentUser.id,
        actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
        actor_role: currentUser.role,
        action: "EXPORT",
        outcome: "SUCCESS",
        resource_type: "AuditLog",
        detail: {
          count: filteredLogs.length,
          format: "json",
        },
      });
      setAuditLogs((currentLogs) => [exportLog, ...currentLogs]);

      const dataStr =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute(
        "download",
        `endocare_audit_export_${new Date().toISOString().split("T")[0]}.json`,
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      toast.success(
        `Audit log (${filteredLogs.length} záznamov) bol exportovaný a export bol zaevidovaný`,
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Export audit logu sa nepodarilo zaznamenať.",
      );
    }
  };

  if (isLoading) {
    return <p role="status">Načítavam audit log…</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3" role="alert">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="px-3 py-2 text-xs font-medium text-white bg-primary rounded-md cursor-pointer"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-danger"
        >
          {actionError}
        </p>
      )}
      <AuditLogToolbar
        users={users}
        patients={patients}
        search={search}
        onSearchChange={setSearch}
        userFilter={userFilter}
        onUserFilterChange={setUserFilter}
        selectedPatientId={selectedPatientId}
        onPatientFilterChange={setSelectedPatientId}
        actionFilter={actionFilter}
        onActionFilterChange={setActionFilter}
        outcomeFilter={outcomeFilter}
        onOutcomeFilterChange={setOutcomeFilter}
        onExport={handleExport}
      />
      <AuditLogTable logs={filteredLogs} onViewDetails={setDetailItem} />
      {detailItem && (
        <AuditLogDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}
    </div>
  );
};
