import { cn } from "@/lib/utils";

type Finger = "left-pinky" | "left-ring" | "left-middle" | "left-index" | "left-thumb" | "right-thumb" | "right-index" | "right-middle" | "right-ring" | "right-pinky";
type KeyDefinition = { label: string; value: string; finger: Finger; wide?: boolean; control?: boolean };

const fingerStyles: Record<Finger, string> = {
  "left-pinky": "bg-[#fce7e8] text-[#a44b56]",
  "left-ring": "bg-[#fff0e0] text-[#a6652b]",
  "left-middle": "bg-[#fff8d9] text-[#837020]",
  "left-index": "bg-[#e8f4df] text-[#4c772c]",
  "left-thumb": "bg-[#e9efff] text-[#4966a7]",
  "right-thumb": "bg-[#e9efff] text-[#4966a7]",
  "right-index": "bg-[#e8f4df] text-[#4c772c]",
  "right-middle": "bg-[#fff8d9] text-[#837020]",
  "right-ring": "bg-[#fff0e0] text-[#a6652b]",
  "right-pinky": "bg-[#fce7e8] text-[#a44b56]",
};

const keyRows: KeyDefinition[][] = [
  [
    { label: "1 !", value: "1", finger: "left-pinky" }, { label: "2 @", value: "2", finger: "left-ring" },
    { label: "3 #", value: "3", finger: "left-middle" }, { label: "4 $", value: "4", finger: "left-index" },
    { label: "5 %", value: "5", finger: "left-index" }, { label: "6 ^", value: "6", finger: "right-index" },
    { label: "7 &", value: "7", finger: "right-index" }, { label: "8 *", value: "8", finger: "right-middle" },
    { label: "9 (", value: "9", finger: "right-ring" }, { label: "0 )", value: "0", finger: "right-pinky" },
    { label: "- _", value: "-", finger: "right-pinky" }, { label: "= +", value: "=", finger: "right-pinky" },
    { label: "⌫", value: "Backspace", finger: "right-pinky", wide: true, control: true },
  ],
  [
    { label: "Tab", value: "Tab", finger: "left-pinky", wide: true, control: true },
    { label: "Q", value: "q", finger: "left-pinky" }, { label: "W", value: "w", finger: "left-ring" },
    { label: "E", value: "e", finger: "left-middle" }, { label: "R", value: "r", finger: "left-index" },
    { label: "T", value: "t", finger: "left-index" }, { label: "Y", value: "y", finger: "right-index" },
    { label: "U", value: "u", finger: "right-index" }, { label: "I", value: "i", finger: "right-middle" },
    { label: "O", value: "o", finger: "right-ring" }, { label: "P", value: "p", finger: "right-pinky" },
    { label: "[ {", value: "[", finger: "right-pinky" }, { label: "] }", value: "]", finger: "right-pinky" },
    { label: "\\ |", value: "\\", finger: "right-pinky" },
  ],
  [
    { label: "Caps", value: "CapsLock", finger: "left-pinky", wide: true, control: true },
    { label: "A", value: "a", finger: "left-pinky" }, { label: "S", value: "s", finger: "left-ring" },
    { label: "D", value: "d", finger: "left-middle" }, { label: "F", value: "f", finger: "left-index" },
    { label: "G", value: "g", finger: "left-index" }, { label: "H", value: "h", finger: "right-index" },
    { label: "J", value: "j", finger: "right-index" }, { label: "K", value: "k", finger: "right-middle" },
    { label: "L", value: "l", finger: "right-ring" }, { label: "; :", value: ";", finger: "right-pinky" },
    { label: "' \"", value: "'", finger: "right-pinky" },
    { label: "Enter", value: "Enter", finger: "right-pinky", wide: true, control: true },
  ],
  [
    { label: "Shift", value: "Shift", finger: "left-pinky", wide: true, control: true },
    { label: "Z", value: "z", finger: "left-pinky" }, { label: "X", value: "x", finger: "left-ring" },
    { label: "C", value: "c", finger: "left-middle" }, { label: "V", value: "v", finger: "left-index" },
    { label: "B", value: "b", finger: "left-index" }, { label: "N", value: "n", finger: "right-index" },
    { label: "M", value: "m", finger: "right-index" }, { label: ", <", value: ",", finger: "right-middle" },
    { label: ". >", value: ".", finger: "right-ring" }, { label: "/ ?", value: "/", finger: "right-pinky" },
    { label: "Shift", value: "Shift", finger: "right-pinky", wide: true, control: true },
  ],
  [{ label: "Space", value: " ", finger: "left-thumb", wide: true }],
];

const homeRow = new Set(["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"]);
const shiftedToBase: Record<string, string> = { "!": "1", "@": "2", "#": "3", "$": "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", "_": "-", "+": "=", "{": "[", "}": "]", "|": "\\", ":": ";", "\"": "'", "<": ",", ">": ".", "?": "/" };

function normalizedPhysicalKey(key: string) {
  const normalized = key.toLowerCase();
  return shiftedToBase[normalized] ?? normalized;
}

export function getFingerForKey(key: string): Finger | null {
  const normalized = normalizedPhysicalKey(key);
  for (const row of keyRows) {
    const match = row.find((entry) => entry.value.toLowerCase() === normalized);
    if (match) return match.finger;
  }
  return null;
}

export function VirtualKeyboard({ activeKey, onKeyPress }: { activeKey?: string; onKeyPress?: (key: string) => void }) {
  const normalizedActiveKey = activeKey ? normalizedPhysicalKey(activeKey) : undefined;
  const activeDefinition = keyRows.flat().find((entry) => entry.value.toLowerCase() === normalizedActiveKey);
  const fingerLabel = activeDefinition?.finger.replaceAll("-", " ");

  return <section className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5" aria-label="Virtual keyboard and finger guide">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-display text-sm font-bold text-ink">Keyboard guide</h3><p className="mt-0.5 text-xs text-muted">Rest your fingers on the highlighted home row.</p></div>
      <p className="min-h-5 text-xs font-semibold text-mint-700" aria-live="polite">{activeDefinition ? `Use your ${fingerLabel}` : ""}</p>
    </div>
    <div className="space-y-1.5" role="group" aria-label="US QWERTY keyboard">
      {keyRows.map((row, rowIndex) => <div className="flex justify-center gap-1" key={rowIndex}>
        {row.map((key) => {
          const isActive = key.value.toLowerCase() === normalizedActiveKey;
          const isHome = homeRow.has(key.value.toLowerCase());
          return <button
            key={`${rowIndex}-${key.label}-${key.value}-${key.finger}`}
            type="button"
            aria-label={key.value === " " ? "Space" : key.value.length === 1 ? key.value : key.value}
            aria-pressed={isActive}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onKeyPress?.(key.value)}
            className={cn(
              "flex h-8 min-w-7 items-center justify-center rounded-md border border-black/[0.04] px-1 text-[9px] font-bold shadow-[0_2px_0_rgba(26,46,42,.09)] transition duration-150 sm:h-9 sm:min-w-8 sm:text-[10px]",
              key.wide ? "min-w-10 px-2 sm:min-w-12" : "",
              key.value === " " ? "min-w-44 sm:min-w-64" : "",
              fingerStyles[key.finger],
              isHome ? "ring-1 ring-inset ring-mint-600/25" : "",
              isActive ? "-translate-y-0.5 scale-105 z-10 bg-mint-600 text-white ring-2 ring-mint-300 shadow-md" : "hover:brightness-95",
              key.control ? "opacity-90" : "",
            )}
            title={key.value === " " ? "Space · left thumb" : `${key.label.replace(/\s.+$/, "")} · ${key.finger.replaceAll("-", " ")}`}
          >{key.label}</button>;
        })}
      </div>)}
    </div>
    <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5" aria-label="Finger color legend">
      {(["left-pinky", "left-ring", "left-middle", "left-index", "left-thumb", "right-thumb", "right-index", "right-middle", "right-ring", "right-pinky"] as Finger[]).map((finger) => <span key={finger} className="inline-flex items-center gap-1 text-[10px] capitalize text-muted"><span className={cn("size-2 rounded-full", fingerStyles[finger].split(" ")[0])} />{finger.replaceAll("-", " ")}</span>)}
    </div>
  </section>;
}
