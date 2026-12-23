export async function register() {
  // Baca snapshot lokal sebelum render pertama. getDataset memakai ulang indeks
  // yang sama sampai versi data berubah, termasuk saat hot reload.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "development" &&
      !process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    try {
      const { readManifest } = await import("./lib/sync/manifest");
      const { state } = await readManifest();
      if (state.meta?.hash) {
        const { getDataset } = await import("./lib/data");
        await getDataset(state.meta);
      }
    } catch (error) {
      console.warn("Snapshot lokal belum siap. Pemuatan akan dicoba lagi saat diminta.", error);
    }
  }

  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build") {
    const { startPaymentReconciliation } = await import("./lib/payment/reconcile");
    startPaymentReconciliation();
  }
}
