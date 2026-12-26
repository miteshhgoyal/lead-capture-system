import { SegmentedControl } from "@/components/admin/AdminPrimitives";
import { PAGE_STYLE_OPTIONS, type PageStyle } from "@/lib/page-style";

/** "Full page" or "Minimal lead page". */
export function PageStylePicker({ value, onChange }: { value: PageStyle; onChange: (v: PageStyle) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-ink-black">Page style</p>
      <SegmentedControl<PageStyle> value={value} onChange={onChange} items={PAGE_STYLE_OPTIONS.map(({ value: v, label }) => ({ value: v, label }))} />
      <p className="text-xs text-mute">{PAGE_STYLE_OPTIONS.find((o) => o.value === value)?.hint}</p>
    </div>
  );
}
