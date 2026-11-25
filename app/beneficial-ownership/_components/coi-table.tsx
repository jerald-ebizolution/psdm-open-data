import { COI_STATUS, type BoEntity, type CoiStatus, RELATIONSHIP_LABEL } from "@/lib/beneficial-ownership-data"
import { cn } from "@/lib/utils"

const STATUS_STYLE: Record<CoiStatus, string> = {
  referred: "bg-orange-50 text-orange-800 ring-orange-200",
  review: "bg-blue-50 text-blue-800 ring-blue-200",
  cleared: "bg-emerald-50 text-emerald-800 ring-emerald-200",
}
const ORDER: Record<CoiStatus, number> = { referred: 0, review: 1, cleared: 2 }

/** 08-D screening matches: supplier owner ↔ official or relative (CSC PDS). Names masked. */
export function CoiTable({ entities }: { entities: BoEntity[] }) {
  const rows = entities
    .flatMap((e) => e.coi.map((m) => ({ entity: e, m })))
    .sort((a, b) => ORDER[a.m.status] - ORDER[b.m.status])

  return (
    <div className="overflow-x-auto border-t">
      <table className="w-full min-w-205 text-sm">
        <thead className="bg-muted/50">
          <tr className="text-left text-xs text-muted-foreground">
            <th className="py-2.5 pl-4 font-medium">Supplier</th>
            <th className="py-2.5 font-medium">Owner</th>
            <th className="py-2.5 font-medium">Matched official</th>
            <th className="py-2.5 font-medium">Relationship</th>
            <th className="py-2.5 font-medium">Procuring entity</th>
            <th className="py-2.5 pr-4 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ entity, m }) => (
            <tr key={`${entity.id}-${m.official.id}`} className="border-t">
              <td className="py-2.5 pl-4 font-medium">{entity.name}</td>
              <td className="py-2.5 font-mono text-xs">{m.owner.initials}</td>
              <td className="py-2.5">
                <span className="font-mono text-xs">{m.official.initials}</span>
                <span className="block text-xs text-muted-foreground">{m.official.position}</span>
              </td>
              <td className="py-2.5">{RELATIONSHIP_LABEL[m.relationship]}</td>
              <td className="max-w-64 truncate py-2.5" title={m.official.agency}>
                {m.official.agency}
              </td>
              <td className="py-2.5 pr-4">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1", STATUS_STYLE[m.status])}>
                  {COI_STATUS[m.status]}
                </span>
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-muted-foreground">
                No conflict-of-interest matches.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
