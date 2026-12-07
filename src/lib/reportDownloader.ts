/**
 * Reusable, secure report downloader for HomeLab Firewall / SOC Dashboard.
 * 
 * - Uses same-origin or absolute fetch with credentials
 * - Verifies response.ok and parses JSON error details
 * - Extracts filename from Content-Disposition header (with fallback)
 * - Converts stream to in-memory Blob and triggers download via object URL
 * - Immediately cleans up object URL to prevent memory leaks
 */
export async function downloadReport(
  endpoint: string,
  fallbackFilename: string
): Promise<string> {
  const response = await fetch(endpoint, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.detail || `Report download failed with status ${response.status}`);
  }

  // Extract filename from Content-Disposition header if present
  let filename = fallbackFilename;
  const disposition = response.headers.get("content-disposition") || response.headers.get("Content-Disposition");
  if (disposition) {
    const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (match && match[1]) {
      const parsed = match[1].replace(/['"]/g, "").trim();
      if (parsed) filename = parsed;
    }
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();

  link.remove();
  URL.revokeObjectURL(url);

  return filename;
}
