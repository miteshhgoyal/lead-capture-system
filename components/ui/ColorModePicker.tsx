import { SegmentedControl } from "@/components/admin/AdminPrimitives";
import { COLOR_MODE_OPTIONS, type ColorMode } from "@/lib/color-mode";

/** "Light mode", "Dark mode" or "No preference". */
export function ColorModePicker({ value, onChange }: { value: ColorMode; onChange: (v: ColorMode) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-ink-black">Page theme</p>
      <SegmentedControl<ColorMode> value={value} onChange={onChange} items={COLOR_MODE_OPTIONS.map(({ value: v, label }) => ({ value: v, label }))} />
      <p className="text-xs text-mute">{COLOR_MODE_OPTIONS.find((o) => o.value === value)?.hint}</p>
    </div>
  );
}
