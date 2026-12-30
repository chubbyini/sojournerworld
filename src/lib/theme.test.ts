import { describe, expect, it } from "vitest";
import { THEME_INIT_SCRIPT, parseThemePreference, resolveTheme } from "./theme";

describe("theme helpers", () => {
  it("parses valid preferences and defaults invalid values to system", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference("sepia")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("resolves theme against prefersDark only when set to system", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("emits a pre-paint script that reads sojourner_theme inside try/catch", () => {
    expect(THEME_INIT_SCRIPT).toContain("sojourner_theme");
    expect(THEME_INIT_SCRIPT).toContain("data-theme");
    expect(THEME_INIT_SCRIPT).toContain("try{");
  });
});
