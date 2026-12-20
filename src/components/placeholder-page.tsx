import { Card, PageHeader } from "@/components/ui";

export function PlaceholderPage({ title, description, columns, rows }: { title: string; description: string; columns: string[]; rows: (string | React.ReactNode)[][] }) {
  return <>
    <PageHeader title={title} description={description} action={<button className="rounded-md border border-white/10 px-3 py-2 text-xs text-[#b6b9bc]">Refresh</button>} />
    <Card className="overflow-hidden">
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/8 text-xs text-[#85898d]">{columns.map(c => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}</tr></thead><tbody>{rows.map((row,i) => <tr key={i} className="border-b border-white/6 last:border-0">{row.map((cell,j) => <td key={j} className="whitespace-nowrap px-4 py-3 text-[#c7c9cb]">{cell}</td>)}</tr>)}</tbody></table></div>
    </Card>
  </>;
}
