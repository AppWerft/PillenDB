import { getPznCache, savePznCache } from "./db.js";

const USE_PZN_CACHE = false;

export function initBarcodeScanner({ app }) {
  let codeReader = null;
  let controls = null;
  let starting = false;
  let stream = null;
  let resolving = false;

  const scanButton = app.querySelector("#scan-pzn");
  const stopButton = app.querySelector("#stop-scan");
  const scannerPanel = app.querySelector("#scanner-panel");
  const video = app.querySelector("#scanner-video");
  const nameInput = app.querySelector("#name");

  // ZXing initialisieren
  function initReader() {
    if (codeReader) return;

    const hints = new Map();

    hints.set("POSSIBLE_FORMATS", [ZXingBrowser.BarcodeFormat.CODE_39]);

    codeReader = new ZXingBrowser.BrowserMultiFormatReader(hints);
  }

  // PZN auflösen
  async function resolvePzn(pzn) {
    console.log('USE_PZN_CACHE',USE_PZN_CACHE);
    // 1. Lokalen Cache prüfen
    if (!!USE_PZN_CACHE) {
      console.log('kein cache => holen');
      const cached = await getPznCache(pzn);

      if (cached) {
        console.log("PZN aus lokalem Cache:", pzn);
        return cached;
      }
    }
    console.log("PZN nicht im Cache, frage Server ab:", pzn);

    // 2. Serverabfrage
    const url = `pzn.php?nocache=${USE_PZN_CACHE?0:1}&pzn=${encodeURIComponent(pzn)}`;
    const response = await fetch(url);

    const text = await response.text();
    console.log("PZN-Serverantwort:", text);
    if (!response.ok) {
      throw new Error(`PZN-Abfrage fehlgeschlagen: HTTP ${response.status}`);
    }

    // 3. JSON auswerten
    const medication = JSON.parse(text);

    // 4. Lokal speichern
    await savePznCache(pzn, medication.name);

    console.log("PZN neu im Cache gespeichert:", pzn);

    return medication;
  }

  // Scanner starten
  async function startScanner() {
    if (starting || resolving) return;

    starting = true;
    scanButton.disabled = true;

    try {
      initReader();

      scannerPanel.hidden = false;

      Object.assign(scannerPanel.style, {
        position: "fixed",
        top: "0",
        left: "0",
        width: "100vw",
        height: "100dvh",
        margin: "0",
        padding: "0",
        zIndex: "99999",
        background: "#000",
        overflow: "hidden",
      });

      Object.assign(video.style, {
        position: "absolute",
        top: "0",
        left: "0",
        width: "100%",
        height: "100%",
        maxWidth: "none",
        maxHeight: "none",
        objectFit: "cover",
        zIndex: "1",
      });

      Object.assign(stopButton.style, {
        position: "absolute",
        bottom: "max(30px, env(safe-area-inset-bottom))",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "100001",
        display: "block",
        padding: "12px 28px",
        fontSize: "16px",
      });

      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 },
        },
      });

      const track = stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities();

      if (capabilities.focusMode?.includes("continuous")) {
        await track.applyConstraints({
          advanced: [{ focusMode: "continuous" }],
        });
      }

      video.srcObject = stream;
      video.muted = true;
      video.autoplay = true;
      video.playsInline = true;

      // ZXing übernimmt die Videowiedergabe
      controls = await codeReader.decodeFromVideoElement(
        video,
        async (result, error) => {
          if (!result || resolving) return;
          const barcode = result.getText().replace("-", "");
          console.log("barcode=" + barcode);
          // barcode ist '-18861777'
          if (!/^\d{8}$/.test(barcode)) return;

          resolving = true;

          // Scanner beenden
          stopScanner();

          try {
            // führendes '-' muss weg
            const medication = await resolvePzn(barcode);
            console.log(medication);
            if (!medication.name) {
              throw new Error("Kein Medikament zur PZN gefunden.");
            }

            nameInput.value = medication.name;

            nameInput.dispatchEvent(new Event("input", { bubbles: true }));
          } catch (error) {
            console.error(error);

            alert(
              "Medikament zur PZN " +
                barcode +
                " konnte nicht gefunden werden.",
            );
          } finally {
            resolving = false;
          }
        },
      );

      starting = false;
    } catch (error) {
      console.error("Kamera-Fehler:", error);

      alert(
        "Kamera konnte nicht gestartet werden. " +
          "Bitte prüfe die Kameraberechtigung.",
      );

      stopScanner();
    }
  }

  // Scanner beenden
  function stopScanner() {
    controls?.stop();
    controls = null;

    stream?.getTracks().forEach((track) => track.stop());
    stream = null;

    video.pause();
    video.srcObject = null;

    scannerPanel.hidden = true;
    scanButton.disabled = false;
    starting = false;
  }

  // Ereignisse
  scanButton.addEventListener("click", startScanner);
  stopButton.addEventListener("click", stopScanner);
}
