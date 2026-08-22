/**
 * Cuestionario de Mascotas — Lógica del cliente
 * Maneja: generación dinámica de formularios, razas, validación y envío al servidor
 */

document.addEventListener('DOMContentLoaded', () => {
    // ---- Referencias al DOM ----
    const petCountSelect = document.getElementById('petCount');
    const petsContainer = document.getElementById('petsContainer');
    const submitSection = document.getElementById('submitSection');
    const petForm = document.getElementById('petForm');
    const btnSubmit = document.getElementById('btnSubmit');
    const toast = document.getElementById('toast');

    // ---- Estado ----
    let currentPetCount = 0;

    // ---- Eventos ----
    petCountSelect.addEventListener('change', handlePetCountChange);
    petForm.addEventListener('submit', handleFormSubmit);
    
    const nombreDuenoInput = document.getElementById('nombreDueno');
    if (nombreDuenoInput) {
        nombreDuenoInput.addEventListener('change', () => clearFieldError(nombreDuenoInput));
        nombreDuenoInput.addEventListener('input', () => clearFieldError(nombreDuenoInput));
    }

    /**
     * Maneja el cambio en el número de mascotas
     */
    function handlePetCountChange() {
        const count = parseInt(petCountSelect.value);
        if (isNaN(count)) return;

        currentPetCount = count;

        // Limpiar contenedor
        petsContainer.innerHTML = '';

        // Generar tarjetas
        for (let i = 1; i <= count; i++) {
            const card = createPetCard(i);
            petsContainer.appendChild(card);
        }

        // Mostrar botón de envío
        submitSection.style.display = 'block';

        // Scroll suave a la primera tarjeta
        setTimeout(() => {
            petsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    /**
     * Crea una tarjeta de formulario para una mascota
     * @param {number} index - Número de la mascota (1-based)
     * @returns {HTMLElement} - Elemento de la tarjeta
     */
    function createPetCard(index) {
        const card = document.createElement('div');
        card.className = 'pet-card';
        card.dataset.index = index;

        card.innerHTML = `
            <div class="pet-card__header">
                <div class="pet-card__number">${index}</div>
                <span class="pet-card__title">Mascota ${index}</span>
                <span class="pet-card__emoji" id="emoji-${index}">🐾</span>
            </div>
            <div class="pet-card__body">
                <!-- Tipo de mascota -->
                <div class="field-group">
                    <label class="field-group__label" for="tipo-${index}">
                        Tipo de mascota <span class="required">*</span>
                    </label>
                    <select id="tipo-${index}" name="tipo-${index}" data-index="${index}" required>
                        <option value="" disabled selected>— Selecciona el tipo —</option>
                        <option value="perro">🐕 Perro</option>
                        <option value="gato">🐈 Gato</option>
                        <option value="pez">🐟 Pez</option>
                        <option value="ave">🐦 Ave</option>
                        <option value="hamster">🐹 Hámster</option>
                    </select>
                </div>

                <!-- Raza de mascota (dinámico) -->
                <div class="field-group">
                    <label class="field-group__label" for="raza-${index}">
                        Raza <span class="required">*</span>
                    </label>
                    <select id="raza-${index}" name="raza-${index}" required disabled>
                        <option value="" disabled selected>— Primero selecciona un tipo —</option>
                    </select>
                </div>

                <!-- Nombre y Edad en fila -->
                <div class="field-row">
                    <div class="field-group">
                        <label class="field-group__label" for="nombre-${index}">
                            Nombre de la mascota <span class="required">*</span>
                        </label>
                        <input type="text" id="nombre-${index}" name="nombre-${index}" 
                               placeholder="Ej: Max, Luna, Nemo..." required>
                    </div>
                    <div class="field-group">
                        <label class="field-group__label" for="edad-${index}">
                            Edad <span class="required">*</span>
                        </label>
                        <input type="text" id="edad-${index}" name="edad-${index}" 
                               placeholder="Ej: 3 años, 6 meses..." required>
                    </div>
                </div>
            </div>
        `;

        // Evento para cambio de tipo de mascota → actualizar razas
        const tipoSelect = card.querySelector(`#tipo-${index}`);
        tipoSelect.addEventListener('change', () => {
            handleTipoChange(index, tipoSelect.value);
        });

        // Limpiar error visual al interactuar
        card.querySelectorAll('select, input').forEach(el => {
            el.addEventListener('change', () => clearFieldError(el));
            el.addEventListener('input', () => clearFieldError(el));
        });

        return card;
    }

    /**
     * Maneja el cambio de tipo de mascota: actualiza razas y emoji
     * @param {number} index - Índice de la mascota
     * @param {string} tipo - Tipo seleccionado
     */
    function handleTipoChange(index, tipo) {
        const razaSelect = document.getElementById(`raza-${index}`);
        const emojiSpan = document.getElementById(`emoji-${index}`);

        // Actualizar emoji
        if (EMOJI_POR_TIPO[tipo]) {
            emojiSpan.textContent = EMOJI_POR_TIPO[tipo];
        }

        // Limpiar y poblar razas
        razaSelect.innerHTML = '<option value="" disabled selected>— Selecciona la raza —</option>';

        const razas = RAZAS_POR_TIPO[tipo];
        if (razas) {
            razas.forEach(raza => {
                const option = document.createElement('option');
                option.value = raza;
                option.textContent = raza;
                razaSelect.appendChild(option);
            });
            razaSelect.disabled = false;
        } else {
            razaSelect.disabled = true;
        }
    }

    /**
     * Maneja el envío del formulario
     * @param {Event} e - Evento submit
     */
    async function handleFormSubmit(e) {
        e.preventDefault();

        // Validar todos los campos
        if (!validateForm()) {
            showToast('Por favor, completa todos los campos marcados con *', 'error');
            return;
        }

        // Recopilar datos
        const data = collectFormData();

        // Deshabilitar botón y mostrar loading
        btnSubmit.disabled = true;
        const originalText = btnSubmit.innerHTML;
        btnSubmit.innerHTML = '<span class="spinner"></span> Enviando...';

        try {
            // Enviar al servidor
            const response = await fetch('/api/respuestas', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showToast(`✅ ${result.mensaje} (Total: ${result.total_registros} registros)`, 'success');
                // Reset del formulario tras éxito
                setTimeout(() => {
                    petForm.reset();
                    petsContainer.innerHTML = '';
                    submitSection.style.display = 'none';
                    currentPetCount = 0;
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 2000);
            } else {
                showToast(`❌ Error: ${result.error}`, 'error');
            }

        } catch (error) {
            console.error('Error al enviar:', error);
            showToast('❌ No se pudo conectar con el servidor. ¿Está corriendo?', 'error');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = originalText;
        }
    }

    /**
     * Valida todos los campos del formulario
     * @returns {boolean} - true si todo es válido
     */
    function validateForm() {
        let isValid = true;

        // Validar nombre del dueño general
        const ownerEl = document.getElementById('nombreDueno');
        if (!ownerEl || !ownerEl.value || ownerEl.value.trim() === '') {
            markFieldError(ownerEl);
            isValid = false;
        } else {
            clearFieldError(ownerEl);
        }

        for (let i = 1; i <= currentPetCount; i++) {
            const fields = [
                { id: `tipo-${i}`, type: 'select' },
                { id: `raza-${i}`, type: 'select' },
                { id: `nombre-${i}`, type: 'input' },
                { id: `edad-${i}`, type: 'input' }
            ];

            fields.forEach(field => {
                const el = document.getElementById(field.id);
                if (!el || !el.value || el.value.trim() === '') {
                    markFieldError(el);
                    isValid = false;
                } else {
                    clearFieldError(el);
                }
            });
        }

        // Si hay errores, hacer shake en el primer campo con error
        if (!isValid) {
            const firstError = document.querySelector('.field-group.error');
            if (firstError) {
                firstError.style.animation = 'shake 0.4s ease';
                setTimeout(() => {
                    firstError.style.animation = '';
                }, 400);
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        return isValid;
    }

    /**
     * Marca un campo con error visual
     * @param {HTMLElement} el - Elemento del campo
     */
    function markFieldError(el) {
        if (!el) return;
        const group = el.closest('.field-group');
        if (group) group.classList.add('error');
    }

    /**
     * Limpia el error visual de un campo
     * @param {HTMLElement} el - Elemento del campo
     */
    function clearFieldError(el) {
        if (!el) return;
        const group = el.closest('.field-group');
        if (group) group.classList.remove('error');
    }

    /**
     * Recopila los datos de todos los formularios
     * @returns {Object} - Objeto con toda la información
     */
    function collectFormData() {
        const mascotas = [];
        const nombreDuenoGeneral = document.getElementById('nombreDueno').value.trim();

        for (let i = 1; i <= currentPetCount; i++) {
            mascotas.push({
                numero: i,
                tipo: capitalize(document.getElementById(`tipo-${i}`).value),
                raza: document.getElementById(`raza-${i}`).value,
                nombre: document.getElementById(`nombre-${i}`).value.trim(),
                edad: document.getElementById(`edad-${i}`).value.trim()
            });
        }

        return {
            nombre_dueno: nombreDuenoGeneral,
            numero_mascotas: currentPetCount,
            mascotas: mascotas
        };
    }

    /**
     * Capitaliza la primera letra de un string
     * @param {string} str
     * @returns {string}
     */
    function capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    /**
     * Muestra un toast de notificación
     * @param {string} message - Mensaje a mostrar
     * @param {string} type - 'success' o 'error'
     */
    function showToast(message, type = 'success') {
        toast.textContent = message;
        toast.className = `toast toast--${type}`;

        // Forzar reflow para reiniciar animación
        toast.offsetHeight;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }
});
