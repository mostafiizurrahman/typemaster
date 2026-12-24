import { createContext, useContext } from "react";

export type FocusModeContextValue = {
  focusMode: boolean;
  setFocusMode: (active: boolean) => void;
};

export const FocusModeContext = createContext<FocusModeContextValue | null>(null);

export function useFocusMode() {
  const value = useContext(FocusModeContext);
  if (!value) throw new Error("useFocusMode must be used inside FocusModeContext.");
  return value;
}
