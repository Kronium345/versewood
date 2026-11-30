import { tw, useTheme } from "@/theme";

// Versewood tokens instead of upstream's hex values, resolved for the current theme
// (AGENTS.md: colors come from useTheme inside components, so dark mode follows the system).
// The island stays black in both themes: it sits on the hardware Dynamic Island.
function usePalette() {
  const { color } = useTheme();
  return {
    island: tw.color("black") ?? "black",
    card: color("surface"),
    accent: color("primary"),
    message: color("muted"),
    avatar: color("canvas"),
    shadow: color("shade"),
  } as const;
}

export { usePalette };
