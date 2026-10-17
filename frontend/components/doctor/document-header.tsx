import { FileText, Search } from "lucide-react";

interface DocumentHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
}

export const DocumentHeader = ({
  search,
  onSearchChange,
}: DocumentHeaderProps) => (
  <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            Moje záznamy a lekárske správy
          </h2>
        </div>
        <p className="text-xs text-muted mt-0.5">
          Archív vystavených nálezov, prepúšťacích a kontrolných správ v súlade
          s HL7 CDA / FHIR
        </p>
      </div>

      <div className="relative w-72">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Vyhľadať v dokumentoch..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border focus:ring-2 focus:ring-[#0F766E]/40"
        />
      </div>
    </div>
  </div>
);
