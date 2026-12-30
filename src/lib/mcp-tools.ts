export function loadEnabledMcpTools(): string[] {
  try {
    return JSON.parse(localStorage.getItem("madar_mcp_tools") || "[]");
  } catch {
    return [];
  }
}
export function saveEnabledMcpTools(tools: string[]) {
  localStorage.setItem("madar_mcp_tools", JSON.stringify(tools));
}
