"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface PriceRangeFilterProps {
  minPrice?: number;
  maxPrice?: number;
  initialMin?: number | string;
  initialMax?: number | string;
  onApply: (min?: number, max?: number) => void;
}

function formatThousands(value: string | number | undefined): string {
  if (value === undefined || value === null || value === "") return "";
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("es-AR");
}

function parseThousands(value: string): number | undefined {
  const digits = value.replace(/\D/g, "");
  if (!digits) return undefined;
  const parsed = Number(digits);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function PriceRangeFilter({
  minPrice,
  maxPrice,
  initialMin,
  initialMax,
  onApply,
}: PriceRangeFilterProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [desde, setDesde] = useState<string>(() => formatThousands(initialMin));
  const [hasta, setHasta] = useState<string>(() => formatThousands(initialMax));
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const numDesde = parseThousands(desde);
    const numHasta = parseThousands(hasta);

    if (numDesde !== undefined && numHasta !== undefined && numDesde > numHasta) {
      setValidationError('El valor "Desde" no puede ser mayor que "Hasta".');
      return;
    }

    onApply(numDesde, numHasta);
  };

  return (
    <div className="border-t border-slate-200 pt-4">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between text-left text-xs font-semibold text-[#0f172a] hover:text-[#0891b2] transition-colors cursor-pointer py-1"
        aria-expanded={isOpen}
      >
        <span>Precio</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#0891b2]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <form onSubmit={handleApply} className="mt-3 space-y-2.5">
          {/* Stack vertically so 6-7 digit ARS amounts never clip inside narrow desktop sidebars. */}
          <div className="space-y-2">
            <div>
              <label
                htmlFor="price-from"
                className="text-[11px] font-medium text-slate-500 block mb-1"
              >
                Desde
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  $
                </span>
                <input
                  id="price-from"
                  type="text"
                  inputMode="numeric"
                  placeholder={minPrice ? formatThousands(minPrice) : "0"}
                  value={desde}
                  onChange={(e) => {
                    setDesde(formatThousands(e.target.value));
                    setValidationError(null);
                  }}
                  className="w-full pl-6 pr-2.5 py-1.5 text-xs tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#06b6d4] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="price-to"
                className="text-[11px] font-medium text-slate-500 block mb-1"
              >
                Hasta
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  $
                </span>
                <input
                  id="price-to"
                  type="text"
                  inputMode="numeric"
                  placeholder={maxPrice ? formatThousands(maxPrice) : "50.000"}
                  value={hasta}
                  onChange={(e) => {
                    setHasta(formatThousands(e.target.value));
                    setValidationError(null);
                  }}
                  className="w-full pl-6 pr-2.5 py-1.5 text-xs tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#06b6d4] transition-colors"
                />
              </div>
            </div>
          </div>

          {validationError && <p className="text-[11px] text-red-600">{validationError}</p>}

          <button
            type="submit"
            className="w-full py-2 rounded-md bg-[#0f172a] hover:bg-[#1e293b] text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Aplicar
          </button>
        </form>
      )}
    </div>
  );
}
