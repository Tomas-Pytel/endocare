"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiError } from "@/lib/api";
import type {
  AuditLogItem,
  AuditOutcome,
  LogItemAction,
} from "@/types/audit-log";
import type { AppUser } from "@/types/user";
import {
  exportAuditLogs,
  getAuditLogs,
  type AuditLogFilters,
} from "@/services/audit-log.service";
import { getUsers } from "@/services/user.service";
import { getLocalDateKey, toDayRange } from "@/utils/formatters";
import { AuditLogDetailModal } from "@/components/admin/audit-log/audit-log-detail-modal";
import { AuditLogTable } from "@/components/admin/audit-log/audit-log-table";
import { AuditLogToolbar } from "@/components/admin/audit-log/audit-log-toolbar";
import { toast } from "sonner";

interface AuditLogLoadState {
  key: string;
  logs: AuditLogItem[];
  error: string | null;
}

const EMPTY_AUDIT_LOGS: AuditLogItem[] = [];
const AUDIT_PAGE_SIZE = 15;

function toAuditLogFilters(
  from: string,
  to: string,
  userFilter: number | "all",
  patientId: number | "all",
  action: LogItemAction | "all",
  outcome: AuditOutcome | "all",
): AuditLogFilters {
  return {
    from,
    to,
    ...(userFilter === "all" ? {} : { actorUserId: userFilter }),
    ...(patientId === "all" ? {} : { patientId }),
    ...(action === "all" ? {} : { action }),
    ...(outcome === "all" ? {} : { outcome }),
  };
}

export const AuditLogView = () => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [usersError, setUsersError] = useState(false);
  const [loadState, setLoadState] = useState<AuditLogLoadState | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [toDate, setToDate] = useState(() => getLocalDateKey());
  const [fromDate, setFromDate] = useState(() => {
    const today = getLocalDateKey();
    const date = new Date(`${today}T00:00:00`);
    date.setDate(date.getDate() - 6);
    return getLocalDateKey(date);
  });
  const [userFilter, setUserFilter] = useState<number | "all">("all");
  const [actionFilter, setActionFilter] = useState<LogItemAction | "all">(
    "all",
  );
  const [outcomeFilter, setOutcomeFilter] = useState<AuditOutcome | "all">(
    "all",
  );
  const [selectedPatientId, setSelectedPatientId] = useState<number | "all">(
    "all",
  );
  const [detailItem, setDetailItem] = useState<AuditLogItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const from = fromDate ? toDayRange(fromDate).from : "";
  const to = toDate ? toDayRange(toDate).to : "";
  const duration = new Date(to).getTime() - new Date(from).getTime();
  const hasInvalidPeriod =
    !fromDate ||
    !toDate ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > 31 * 24 * 60 * 60 * 1000;
  const requestKey = JSON.stringify([
    fromDate,
    toDate,
    userFilter,
    selectedPatientId,
    actionFilter,
    outcomeFilter,
    loadAttempt,
  ]);
  const currentLoad = loadState?.key === requestKey ? loadState : null;
  const auditLogs = currentLoad?.logs ?? EMPTY_AUDIT_LOGS;
  const loadError = hasInvalidPeriod
    ? "Obdobie musí mať od 1 do 31 dní."
    : (currentLoad?.error ?? null);
  const isLoading = !hasInvalidPeriod && currentLoad === null;
  // Client-side pagination (records are already loaded). The page is tied to requestKey,
  // so changing a filter or the period returns the view to the first page
  const [pageState, setPageState] = useState({ key: requestKey, page: 1 });
  const totalPages = Math.max(1, Math.ceil(auditLogs.length / AUDIT_PAGE_SIZE));
  const currentPage = Math.min(
    pageState.key === requestKey ? pageState.page : 1,
    totalPages,
  );
  const pageLogs = auditLogs.slice(
    (currentPage - 1) * AUDIT_PAGE_SIZE,
    currentPage * AUDIT_PAGE_SIZE,
  );

  useEffect(() => {
    let isActive = true;

    void getUsers()
      .then((loadedUsers) => {
        if (!isActive) return;
        setUsers(loadedUsers);
      })
      .catch(() => {
        if (!isActive) return;
        setUsersError(true);
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    if (hasInvalidPeriod) {
      return () => {
        isActive = false;
      };
    }

    const filters = toAuditLogFilters(
      from,
      to,
      userFilter,
      selectedPatientId,
      actionFilter,
      outcomeFilter,
    );

    void getAuditLogs(filters)
      .then((loadedLogs) => {
        if (isActive) {
          setLoadState({ key: requestKey, logs: loadedLogs, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadState({
          key: requestKey,
          logs: [],
          error:
            error instanceof ApiError && error.status === 400
              ? "Neplatné obdobie alebo filter."
              : "Audit log sa nepodarilo načítať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [
    fromDate,
    toDate,
    userFilter,
    selectedPatientId,
    actionFilter,
    outcomeFilter,
    loadAttempt,
    requestKey,
    from,
    to,
    hasInvalidPeriod,
  ]);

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
    if (selectedPatientId !== "all" && !patientNames.has(selectedPatientId)) {
      patientNames.set(selectedPatientId, `Pacient #${selectedPatientId}`);
    }
    return Array.from(patientNames, ([id, name]) => ({ id, name }));
  }, [auditLogs, selectedPatientId]);

  const handleExport = async () => {
    if (hasInvalidPeriod || isExporting) return;

    setIsExporting(true);
    try {
      const logs = await exportAuditLogs(
        toAuditLogFilters(
          from,
          to,
          userFilter,
          selectedPatientId,
          actionFilter,
          outcomeFilter,
        ),
      );
      const blob = new Blob([JSON.stringify(logs, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `endocare_audit_${fromDate}_${toDate}.json`;
      try {
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      toast.success(`Export dokončený (počet záznamov: ${logs.length})`);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 400) {
        toast.error("Neplatné obdobie alebo filter.");
      } else if (error instanceof ApiError && error.status === 403) {
        toast.error("Na túto akciu nemáte oprávnenie.");
      } else {
        toast.error("Export audit logu sa nepodarilo vykonať.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AuditLogToolbar
        users={users}
        patients={patients}
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        userFilter={userFilter}
        onUserFilterChange={setUserFilter}
        selectedPatientId={selectedPatientId}
        onPatientFilterChange={setSelectedPatientId}
        actionFilter={actionFilter}
        onActionFilterChange={setActionFilter}
        outcomeFilter={outcomeFilter}
        onOutcomeFilterChange={setOutcomeFilter}
        onExport={handleExport}
        isExportDisabled={hasInvalidPeriod || isExporting}
        isExporting={isExporting}
      />
      {usersError && (
        <p role="alert" className="text-sm text-danger">
          Zoznam používateľov sa nepodarilo načítať.
        </p>
      )}
      {isLoading && <p role="status">Načítavam audit log…</p>}
      {loadError && (
        <div className="space-y-3" role="alert">
          <p>{loadError}</p>
          {currentLoad?.error && (
            <button
              type="button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
              className="px-3 py-2 text-xs font-medium text-white bg-primary rounded-md cursor-pointer"
            >
              Skúsiť znova
            </button>
          )}
        </div>
      )}
      {!isLoading && !loadError && auditLogs.length === 1000 && (
        <p className="text-sm text-muted" role="status">
          Zobrazených je 1000 najnovších záznamov. Zúžte obdobie alebo filtre.
        </p>
      )}
      {!isLoading && !loadError && (
        <AuditLogTable
          logs={pageLogs}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setPageState({ key: requestKey, page })}
          onViewDetails={setDetailItem}
        />
      )}
      {detailItem && (
        <AuditLogDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}
    </div>
  );
};
