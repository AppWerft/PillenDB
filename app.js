console.log("APP.JS NEU GELADEN", new Date().toISOString());

import { initStockActions } from "./handlers/stock-actions.js";
import { initOrderActions } from "./handlers/order-actions.js";
import {
  deleteMedication,
  getMedications,
  saveMedication,
  getOrderData,
  saveOrderData,
} from "./handlers/db.js";

import { initBarcodeScanner } from "./handlers/barcode-scanner.js?v=16";

let medications = [];

// --------------------------------------------------
// Datum und Bestandsberechnung
// --------------------------------------------------

function todayISO() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function calculateStock(medication) {
  const inventoryDate = new Date(
    (medication.inventoryDate || todayISO()) + "T00:00:00",
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Math.floor((today - inventoryDate) / 86400000);

  return medication.stock - days * medication.dailyConsumption;
}

// --------------------------------------------------
// Medikamentenliste rendern
// --------------------------------------------------

async function renderMedications() {
  const app = document.querySelector("#app");

  app.innerHTML = `
        <header class="app-header">
            <h1>PillenDB</h1>

            <button type="button"
                    id="menu-toggle"
                    class="menu-button"
                    aria-label="Neues Medikament"
                    aria-expanded="false">
                ➕
            </button>
        </header>

        <div class="medication-list"></div>

        <article class="card medication-card"
                 id="medication-panel"
                 hidden>

            <h2>Medikament zufügen</h2>

            <form id="medication-form">
      <table><tr><td>
                <div class="input-with-action">
                   <div class="form-field">
                      <label for="name">Name</label>
                      <input id="name"
                            name="name"
                            autocomplete="off"
                            required
                            placeholder="Medikament">
                  </div>
          </td><td>
                 <img style="margin:40px 0 0 10px" id="scan-pzn" src="./barcode.png" width="40">
              </div>
          </td></tr></table>
    <div id="scanner-panel" hidden>
    <video id="scanner-video" autoplay muted playsinline></video>
    <button type="button" id="stop-scan">Abbrechen</button>
</div>
                <label for="stock">
                    Aktueller Bestand (Tabletten)
                </label>

                <input id="stock"
                       name="stock"
                       type="number"
                       min="0"
                       step="1"
                       autocomplete="off"
                       required
                       placeholder="z. B. 68">

                <label for="consumption">
                    Tagesverbrauch
                </label>

                <input id="consumption"
                       name="consumption"
                       type="number"
                       min="0"
                       autocomplete="off"
                       step="0.5"
                       required
                       placeholder="z. B. 2">

                <button type="submit">Hinzufügen</button>

            </form>
        </article>

       <!-- Bottom-Slider -->

<div id="medication-actions" class="bottom-sheet">

    <button type="button"
            class="sheet-backdrop"
            id="sheet-close"
            aria-label="Schließen">
    </button>

    <div class="bottom-sheet-content">

        <div class="sheet-handle"></div>

        <h3 id="sheet-title">Medikament</h3>

        <!-- Aktionsauswahl -->

        <div id="sheet-actions">

            <button type="button"
                    id="action-add"
                    class="sheet-action">
                <span>＋</span> Packung hinzufügen
            </button>
            <button type="button"
                    id="action-order"
                    class="sheet-action">
                <span style="font-size:130%">✉</span> Nachbestellung
            </button>   
            <button type="button"
                    id="action-delete"
                    class="sheet-action delete-action">
                <span>🗑</span> Löschen
            </button>

        </div>

        <!-- Bestand aktualisieren -->

        <div id="stock-update-panel" hidden>

            <h3 id="stock-update-title">
                Bestand aktualisieren
            </h3>

            <div id="initial-stock-fields" hidden>

                <label for="current-stock">
                    Aktueller Bestand (Einheiten)
                </label>

                <input type="number"
                       id="current-stock"
                       min="0"
                       step="1"
                       placeholder="z. B. 23">

            </div>

            <div>

                <label for="package-size">
                    Packungsgröße (Einheiten)
                </label>

                <input type="number"
                       id="package-size"
                       min="1"
                       step="1">

            </div>

            <div id="package-count-field">

                <label for="package-count">
                    Anzahl Packungen
                </label>

                <input type="number"
                       id="package-count"
                       min="1"
                       step="1"
                       value="1">

            </div>

            <button type="button"
                    id="save-stock-update"
                    class="primary-action">
                Bestand übernehmen
            </button>

        </div>
        <!-- Nachbestellung -->

        <div id="order-panel" hidden>

            <h3 id="order-title">
                Nachbestellung
            </h3>

            <div>
                <label for="order-email">
                    E-Mail-Adresse der Arztpraxis
                </label>

                <input type="email"
                    id="order-email"
                    placeholder="praxis@beispiel.de">
            </div>

            <div>
                <label for="order-kvnr">
                    Krankenversichertennummer (KVNR)
                </label>

                <input type="text"
                    id="order-kvnr"
                    maxlength="10"
                    placeholder="A000500015"
                    autocomplete="off">
            </div>

            <div>
                <label for="order-birthdate">
                    Geburtsdatum
                </label>

                <input type="date"
                    id="order-birthdate">
            </div>

            <div>
                <label for="order-message">
                    Nachricht
                </label>

                <textarea id="order-message"
                        rows="7"></textarea>
            </div>

            <button type="button"
                    id="send-order"
                    class="primary-action">
                E-Mail vorbereiten
            </button>

        </div>

    </div>

</div>
    `;
  initBarcodeScanner({ app });

  const panel = app.querySelector("#medication-panel");
  const toggle = app.querySelector("#menu-toggle");
  const list = app.querySelector(".medication-list");
  const sheet = app.querySelector("#medication-actions");

  let selectedMedicationId = null;

  // --------------------------------------------------
  // Kopfmenü: Neuanlage
  // --------------------------------------------------

  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;

    toggle.setAttribute("aria-expanded", String(!panel.hidden));

    if (!panel.hidden) {
      app.querySelector("#name").focus();
    }
  });

  // --------------------------------------------------
  // Medikamentenliste
  // --------------------------------------------------

  list.innerHTML = medications
    .map((medication) => {
      const stock = calculateStock(medication);

      const remainingDays =
        medication.dailyConsumption > 0
          ? Math.max(0, Math.ceil(stock / medication.dailyConsumption))
          : null;

      const isCritical = remainingDays !== null && remainingDays < 7;

      const barWidth =
        remainingDays === null
          ? 100
          : Math.min(100, Math.max(0, (remainingDays / 30) * 100));

      return `
            <article class="card"
                     data-id="${escapeHTML(medication.id)}">

                <div class="medication-header">

                    <h2>${escapeHTML(medication.name)}</h2>

                    <button class="medication-menu"
                            data-id="${escapeHTML(medication.id)}"
                            aria-label="Aktionen für ${escapeHTML(medication.name)}">
                        ⋮
                    </button>

                </div>

                <div class="medication-data">

                    <div>
                        <span class="muted">Bestand heute</span>
                        <strong>
                            ${Math.max(0, stock)} Tabletten
                        </strong>
                    </div>

                    <div>
                        <span class="muted">Tagesverbrauch</span>
                        <strong>
                            ${medication.dailyConsumption} täglich
                        </strong>
                    </div>

                </div>

                <div class="stock-status">

                    <div class="stock-bar">

                        <div class="stock-bar-fill ${
                          isCritical ? "critical" : "normal"
                        }"
                        style="width: ${barWidth}%">
                        </div>

                    </div>

                    <strong class="${
                      isCritical ? "critical-text" : "normal-text"
                    }">

                        ${
                          remainingDays === null
                            ? "Keine Verbrauchsangabe"
                            : `Noch ${remainingDays} Tage`
                        }

                    </strong>

                </div>

            </article>
        `;
    })
    .join("");

  // --------------------------------------------------
  // Bottom-Slider öffnen
  // --------------------------------------------------

  list.addEventListener("click", (event) => {
    const button = event.target.closest(".medication-menu");

    if (!button) return;

    selectedMedicationId = button.dataset.id;

    const medication = medications.find(
      (item) => item.id === selectedMedicationId,
    );

    if (!medication) return;

    app.querySelector("#sheet-title").textContent = medication.name;
    app.querySelector("#sheet-actions").hidden = false;
    app.querySelector("#stock-update-panel").hidden = true;
    app.querySelector("#order-panel").hidden = true;

    sheet.classList.add("is-open");
    sheet.classList.add("is-open");
  });

  // --------------------------------------------------
  // Bottom-Slider schließen
  // --------------------------------------------------

  function closeSheet() {
    sheet.classList.remove("is-open");

    selectedMedicationId = null;
  }

  app.querySelector("#sheet-close").addEventListener("click", closeSheet);

  // --------------------------------------------------
  // Aktion: Packung zu bestehendem Medikament hinzufügen
  // --------------------------------------------------

  initStockActions({
    app,
    medications,
    getSelectedMedicationId: () => selectedMedicationId,
    saveMedication,
    calculateStock,
    todayISO,
    renderMedications,
  });
  initOrderActions({
    app,
    medications,
    getSelectedMedicationId: () => selectedMedicationId,
  });

  // --------------------------------------------------
  // Aktion: Medikament löschen
  // --------------------------------------------------

  app.querySelector("#action-delete").addEventListener("click", async () => {
    const id = selectedMedicationId;

    const medication = medications.find((item) => item.id === id);

    if (!medication) return;

    if (!confirm(`Möchtest du ${medication.name} wirklich löschen?`)) return;

    try {
      await deleteMedication(id);

      medications = medications.filter((item) => item.id !== id);

      renderMedications();
    } catch (error) {
      console.error("Löschen fehlgeschlagen:", error);

      alert("Das Medikament konnte nicht gelöscht werden.");
    }
  });

  // --------------------------------------------------
  // Formular
  // --------------------------------------------------

  app
    .querySelector("#medication-form")
    .addEventListener("submit", addMedication);
}

// --------------------------------------------------
// Medikament hinzufügen
// --------------------------------------------------

async function addMedication(event) {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);

  const medication = {
    id: Date.now().toString(),

    name: formData.get("name").trim(),

    stock: Number(formData.get("stock")),

    inventoryDate: todayISO(),

    dailyConsumption: Number(formData.get("consumption")),
  };

  try {
    await saveMedication(medication);

    medications.push(medication);

    renderMedications();
  } catch (error) {
    console.error("Speichern fehlgeschlagen:", error);

    alert("Das Medikament konnte nicht gespeichert werden.");
  }
}

// --------------------------------------------------
// HTML-Ausgabe absichern
// --------------------------------------------------

function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

// --------------------------------------------------
// Initialisierung
// --------------------------------------------------

async function init() {
  try {
    medications = await getMedications();

    renderMedications();
  } catch (error) {
    console.error("Datenbankfehler:", error);

    document.querySelector("#app").textContent =
      "Die Medikamentendaten konnten nicht geladen werden.";
  }
}

init();
