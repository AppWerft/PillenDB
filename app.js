
let medications = [];
function todayISO() {
    const date = new Date();
    const offset = date.getTimezoneOffset();

    return new Date(date.getTime() - offset * 60000)
        .toISOString().slice(0, 10);
}

function calculateStock(medication) {
    const inventoryDate = new Date(
        (medication.inventoryDate || todayISO()) + 'T00:00:00'
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = Math.floor(
        (today - inventoryDate) / 86400000
    );

    return medication.stock -
        days * medication.dailyConsumption;
}
async function renderMedications() {
    const app = document.querySelector('#app');

    app.innerHTML = `
        <h2>Meine Medikamente</h2>
        <div class="medication-list"></div>

        <article class="card medication-card"
        
            <h2>Medikament hinzufügen</h2>

            <form id="medication-form">
                <label for="name">Name</label>
                <input id="name" name="name" required
                       placeholder="Medikament">

                <label for="stock">Aktueller Bestand (Tabletten)</label>
                <input id="stock" name="stock" type="number"
                       min="0" step="1" required placeholder="z. B. 68">

                <label for="consumption">Tagesverbrauch</label>
                <input id="consumption" name="consumption"
                       type="number" min="0" step="0.5"
                       required placeholder="z. B. 2">

                <button type="submit">Hinzufügen</button>
            </form>
        </section>
    `;

    const list = app.querySelector('.medication-list');


    list.innerHTML = medications.map(medication => {

        // Bestand heute berechnen
        const stock = calculateStock(medication);

        // Verbleibende Tage berechnen
        const remainingDays = medication.dailyConsumption > 0
            ? Math.max(0, Math.ceil(stock / medication.dailyConsumption))
            : null;

        // Unter 7 Tagen wird der Balken rot
        const isCritical = remainingDays !== null && remainingDays < 7;

        // 30 Tage entsprechen 100 % Balkenbreite
        const barWidth = remainingDays === null
            ? 100
            : Math.min(100, Math.max(0, remainingDays / 30 * 100));

        return `
        <article class="card"
                 data-id="${medication.id}">

            <h2>${escapeHTML(medication.name)}</h2>

            <div class="medication-data">
                <div>
                    <span class="muted">Bestand heute</span>
                    <strong>${Math.max(0, stock)} Tabletten</strong>
                </div>

                <div>
                    <span class="muted">Tagesverbrauch</span>
                    <strong>${medication.dailyConsumption} täglich</strong>
                </div>
            </div>

            <div class="stock-status">
                <div class="stock-bar">
                    <div class="stock-bar-fill ${isCritical ? 'critical' : 'normal'}"
                         style="width: ${barWidth}%">
                    </div>
                </div>

                <strong class="${isCritical ? 'critical-text' : 'normal-text'}">
                    ${remainingDays === null
                ? 'Keine Verbrauchsangabe'
                : `Noch ${remainingDays} Tage`}
                </strong>
            </div>

            <button class="delete-button"
                    data-id="${medication.id}">
                Löschen
            </button>

        </article>
    `;
    }).join('');

    // Löschbutton aktivieren
    list.querySelectorAll('.delete-button').forEach(button => {
        button.addEventListener('click', async () => {
            const id = button.dataset.id;

            const medication = medications.find(
                item => item.id === id
            );

            if (!medication) return;

            if (!confirm(`Möchtest du ${medication.name} wirklich löschen?`)) {
                return;
            }

            try {
                await deleteMedication(id);

                medications = medications.filter(
                    item => item.id !== id
                );

                renderMedications();

            } catch (error) {
                console.error('Löschen fehlgeschlagen:', error);
                alert('Das Medikament konnte nicht gelöscht werden.');
            }
        });
    });



    app.querySelector('#medication-form')
        .addEventListener('submit', addMedication);
}

async function addMedication(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const medication = {
        id: Date.now().toString(),//xcrypto.randomUUID(),
        name: formData.get('name').trim(),
        stock: Number(formData.get('stock')),
        inventoryDate: todayISO(),
        dailyConsumption: Number(formData.get('consumption'))
    };

    try {
        await saveMedication(medication);

        medications.push(medication);
        renderMedications();

    } catch (error) {
        console.error('Speichern fehlgeschlagen:', error);
        alert('Das Medikament konnte nicht gespeichert werden.');
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

async function init() {
    try {
        medications = await getMedications();
        renderMedications();
    } catch (error) {
        console.error('Datenbankfehler:', error);
        document.querySelector('#app').textContent =
            'Die Medikamentendaten konnten nicht geladen werden.';
    }
}

init();
