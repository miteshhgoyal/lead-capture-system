import { SegmentedControl } from "@/components/admin/AdminPrimitives";
import type { LogoStyle } from "@/lib/logo-style";

/** "Logo as is" or "Profile picture" (always a 1:1 circle). */
export function LogoStylePicker({ value, onChange }: { value: LogoStyle; onChange: (v: LogoStyle) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-ink-black">Show it as</p>
      <SegmentedControl<LogoStyle>
        value={value}
        onChange={onChange}
        items={[
          { value: "logo", label: "Logo as is" },
          { value: "profile", label: "Profile picture" },
        ]}
      />
    </div>
  );
}
