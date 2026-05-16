// Lista en memoria de todas las guías registradas
const guias = [];

// Flujo permitido de estados
const FLUJO = ['pendiente', 'transito', 'entregado'];

const ETIQUETAS = {
    pendiente: 'Pendiente',
    transito: 'En tránsito',
    entregado: 'Entregado'
};

// Referencias al DOM 
const form = document.getElementById('form-guia');
const inputs = {
    numero: document.getElementById('numero'),
    origen: document.getElementById('origen'),
    destino: document.getElementById('destino'),
    destinatario: document.getElementById('destinatario'),
    fecha: document.getElementById('fecha'),
    estado: document.getElementById('estado')
};
const formFeedback = document.getElementById('form-feedback');
const tbody = document.getElementById('tbody-guias');

const statActivas = document.getElementById('stat-activas');
const statTransito = document.getElementById('stat-transito');
const statEntregadas = document.getElementById('stat-entregadas');

const inputBuscar = document.getElementById('input-buscar');
const btnBuscar = document.getElementById('btn-buscar');
const btnLimpiarBuscar = document.getElementById('btn-limpiar-buscar');
const buscarFeedback = document.getElementById('buscar-feedback');

const modal = document.getElementById('modal-historial');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const historialLista = document.getElementById('historial-lista');

// Helpers 
function ahora() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function limpiarErrores() {
    document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
    Object.values(inputs).forEach(i => i.classList && i.classList.remove('invalid'));
    formFeedback.textContent = '';
    formFeedback.className = 'form-feedback';
}

function mostrarError(campo, mensaje) {
    const span = document.querySelector(`.error-msg[data-error="${campo}"]`);
    if (span) span.textContent = mensaje;
    if (inputs[campo]) inputs[campo].classList.add('invalid');
}

// Validación
function validar(datos) {
    let ok = true;
    limpiarErrores();

    if (!datos.numero) { mostrarError('numero', 'El número de guía es obligatorio.'); ok = false; }
    else if (guias.some(g => g.numero.toLowerCase() === datos.numero.toLowerCase())) {
        mostrarError('numero', 'Ya existe una guía con este número.');
        ok = false;
    }
    if (!datos.origen)       { mostrarError('origen', 'El origen es obligatorio.'); ok = false; }
    if (!datos.destino)      { mostrarError('destino', 'El destino es obligatorio.'); ok = false; }
    if (!datos.destinatario) { mostrarError('destinatario', 'El destinatario es obligatorio.'); ok = false; }
    if (!datos.fecha)        { mostrarError('fecha', 'La fecha es obligatoria.'); ok = false; }

    return ok;
}

// Registro
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const datos = {
        numero: inputs.numero.value.trim(),
        origen: inputs.origen.value.trim(),
        destino: inputs.destino.value.trim(),
        destinatario: inputs.destinatario.value.trim(),
        fecha: inputs.fecha.value,
        estado: inputs.estado.value
    };

    if (!validar(datos)) {
        formFeedback.textContent = 'Por favor corrige los campos marcados.';
        formFeedback.className = 'form-feedback error';
        return;
    }

    const nueva = {
        ...datos,
        ultimaActualizacion: ahora(),
        historial: [{ estado: datos.estado, fecha: ahora() }]
    };
    guias.push(nueva);

    formFeedback.textContent = `Guía ${nueva.numero} registrada correctamente.`;
    formFeedback.className = 'form-feedback ok';

    form.reset();
    renderLista();
    actualizarPanel();
});

// Render lista 
function renderLista(filtro = null) {
    tbody.innerHTML = '';
    const lista = filtro ? guias.filter(filtro) : guias;

    if (lista.length === 0) {
        const msg = filtro ? 'No se encontraron resultados.' : 'No hay guías registradas todavía.';
        tbody.innerHTML = `<tr class="empty-row"><td colspan="7">${msg}</td></tr>`;
        return;
    }

    lista.forEach(g => {
        const tr = document.createElement('tr');
        const siguiente = obtenerSiguienteEstado(g.estado);
        tr.innerHTML = `
            <td><strong>${g.numero}</strong></td>
            <td><span class="status ${g.estado}">${ETIQUETAS[g.estado]}</span></td>
            <td>${g.origen}</td>
            <td>${g.destino}</td>
            <td>${g.destinatario}</td>
            <td>${g.ultimaActualizacion}</td>
            <td>
                <button class="btn-sm" data-action="actualizar" data-numero="${g.numero}" ${siguiente ? '' : 'disabled'}>
                    ${siguiente ? `→ ${ETIQUETAS[siguiente]}` : 'Finalizada'}
                </button>
                <button class="btn-sm outline" data-action="historial" data-numero="${g.numero}">Historial</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Flujo de estados 
function obtenerSiguienteEstado(actual) {
    const idx = FLUJO.indexOf(actual);
    if (idx === -1 || idx === FLUJO.length - 1) return null;
    return FLUJO[idx + 1];
}

// Delegación de eventos en la tabla
tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const numero = btn.dataset.numero;
    const guia = guias.find(g => g.numero === numero);
    if (!guia) return;

    if (btn.dataset.action === 'actualizar') {
        const sig = obtenerSiguienteEstado(guia.estado);
        if (!sig) return;
        guia.estado = sig;
        guia.ultimaActualizacion = ahora();
        guia.historial.push({ estado: sig, fecha: ahora() });
        renderLista();
        actualizarPanel();
    }

    if (btn.dataset.action === 'historial') {
        abrirHistorial(guia);
    }
});

// Panel de estado
function actualizarPanel() {
    const activas = guias.filter(g => g.estado !== 'entregado').length;
    const transito = guias.filter(g => g.estado === 'transito').length;
    const entregadas = guias.filter(g => g.estado === 'entregado').length;
    statActivas.textContent = activas;
    statTransito.textContent = transito;
    statEntregadas.textContent = entregadas;
}

// Modal historial 
function abrirHistorial(guia) {
    modalTitle.textContent = `Historial · ${guia.numero}`;
    historialLista.innerHTML = '';
    guia.historial.forEach((h, i) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span class="hist-estado">${i + 1}. ${ETIQUETAS[h.estado]}</span>
            <span class="hist-fecha">${h.fecha}</span>
        `;
        historialLista.appendChild(li);
    });
    modal.hidden = false;
}

modalClose.addEventListener('click', () => { modal.hidden = true; });
modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });

// Búsqueda
function buscar() {
    const q = inputBuscar.value.trim().toLowerCase();
    buscarFeedback.textContent = '';
    buscarFeedback.className = 'form-feedback';
    if (!q) {
        buscarFeedback.textContent = 'Escribe un número de guía para buscar.';
        buscarFeedback.className = 'form-feedback error';
        return;
    }
    const encontradas = guias.filter(g => g.numero.toLowerCase().includes(q));
    if (encontradas.length === 0) {
        buscarFeedback.textContent = `No se encontraron guías que coincidan con "${q}".`;
        buscarFeedback.className = 'form-feedback error';
    } else {
        buscarFeedback.textContent = `${encontradas.length} resultado(s) encontrado(s).`;
        buscarFeedback.className = 'form-feedback ok';
    }
    renderLista(g => g.numero.toLowerCase().includes(q));
    document.getElementById('lista').scrollIntoView({ behavior: 'smooth' });
}

btnBuscar.addEventListener('click', buscar);
inputBuscar.addEventListener('keydown', (e) => { if (e.key === 'Enter') buscar(); });
btnLimpiarBuscar.addEventListener('click', () => {
    inputBuscar.value = '';
    buscarFeedback.textContent = '';
    buscarFeedback.className = 'form-feedback';
    renderLista();
});

// Init
renderLista();
actualizarPanel();
