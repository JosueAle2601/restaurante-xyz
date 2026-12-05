
const formReserva = document.getElementById('reserva-form');
const listaReservas = document.getElementById('reservas-list');
const selectMesa = document.getElementById('mesa');

const mesaForm = document.getElementById('mesa-form');
const mesasList = document.getElementById('mesas-list');

let reservaEditando = null;
let mesaEditando = null;

const estadosReserva = [
    'pendiente',
    'confirmada',
    'cancelada',
    'finalizada'
];

// -----------------------------
// MESAS: CARGAR EN SELECT
// -----------------------------

async function cargarMesasSelect() {
    try {
        const result = await apiRequest(`${API.reservas}/mesas`);

        selectMesa.innerHTML =
            '<option value="">Seleccione una mesa</option>';

        result.data
            .filter(mesa => mesa.estado === 'disponible')
            .forEach(mesa => {
                const option = document.createElement('option');
                option.value = mesa.id;
                option.textContent =
                    `${mesa.numero} - Capacidad: ${mesa.capacidad}`;
                selectMesa.appendChild(option);
            });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// RESERVAS: CARGAR
// -----------------------------

async function cargarReservas() {
    try {
        const result = await apiRequest(`${API.reservas}/reservas`);

        listaReservas.replaceChildren();

        result.data.forEach(reserva => {
            const row = document.createElement('tr');

            const values = [
                reserva.id,
                reserva.nombre_cliente,
                reserva.telefono_cliente,
                reserva.cantidad_personas,
                reserva.fecha,
                reserva.hora,
                reserva.mesa?.numero ?? reserva.mesa_id,
                reserva.observaciones || 'Sin observaciones',
                reserva.estado
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value ?? '';
                row.appendChild(cell);
            });

            const actions = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.textContent = 'Editar';
            editButton.addEventListener('click', () => {
                editarReserva(reserva);
            });

            actions.appendChild(editButton);

            if (['pendiente', 'confirmada'].includes(reserva.estado)) {
                const cancelButton = document.createElement('button');
                cancelButton.type = 'button';
                cancelButton.textContent = 'Cancelar';
                cancelButton.addEventListener('click', () => {
                    cancelarReserva(reserva.id);
                });
                actions.appendChild(cancelButton);
            }

            row.appendChild(actions);
            listaReservas.appendChild(row);
        });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// RESERVAS: EDITAR
// -----------------------------

async function editarReserva(reserva) {
    reservaEditando = reserva.id;
    await cargarMesasSelect();

    document.getElementById('nombre').value =
        reserva.nombre_cliente;

    document.getElementById('telefono').value =
        reserva.telefono_cliente;

    document.getElementById('personas').value =
        reserva.cantidad_personas;

    document.getElementById('fecha').value =
        reserva.fecha;

    document.getElementById('hora').value =
        reserva.hora.substring(0, 5);

	document.getElementById('estado').value =
		reserva.estado;

    document.getElementById('observaciones').value =
        reserva.observaciones || '';

    // Incluir también la mesa actual aunque no esté disponible.
    const mesaActual = reserva.mesa_id;

    if (
        mesaActual &&
        !Array.from(selectMesa.options).some(
            option => Number(option.value) === Number(mesaActual)
        )
    ) {
        const option = document.createElement('option');
        option.value = mesaActual;
        option.textContent =
            reserva.mesa?.numero ?? `Mesa ${mesaActual}`;
        selectMesa.appendChild(option);
    }

    selectMesa.value = mesaActual;

    formReserva.querySelector('button[type="submit"]').textContent =
        'Guardar Cambios';

    formReserva.scrollIntoView({ behavior: 'smooth' });
}

// -----------------------------
// RESERVAS: REGISTRAR / ACTUALIZAR
// -----------------------------

formReserva.addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        nombre_cliente: document.getElementById('nombre').value,
        telefono_cliente: document.getElementById('telefono').value,
        cantidad_personas: Number(
            document.getElementById('personas').value
        ),
        fecha: document.getElementById('fecha').value,
        hora: document.getElementById('hora').value + ':00',
        mesa_id: Number(selectMesa.value),
		estado: document.getElementById('estado').value,
        observaciones: document.getElementById('observaciones').value
    };

    try {
        if (reservaEditando) {
            await apiRequest(
                `${API.reservas}/reservas/${reservaEditando}`,
                { method: 'PUT', body: data }
            );
            showMessage('message', 'Reserva actualizada correctamente');
        } else {
            await apiRequest(`${API.reservas}/reservas`, {
                method: 'POST',
                body: data
            });
            showMessage('message', 'Reserva registrada correctamente');
        }

        reservaEditando = null;
        formReserva.reset(); // Esto volverá el select a "pendiente" automáticamente
        formReserva.querySelector('button[type="submit"]').textContent = 'Registrar Reserva';
        await cargarReservas();
        await cargarMesasSelect();
    } catch (error) {
        showMessage('message', error.message);
    }
});

// -----------------------------
// RESERVAS: CANCELAR
// -----------------------------

async function cancelarReserva(id) {
    if (!confirm('¿Deseas cancelar esta reserva?')) return;

    try {
        await apiRequest(`${API.reservas}/reservas/${id}`, {
            method: 'DELETE'
        });

        showMessage('message', 'Reserva cancelada correctamente');

        await cargarReservas();

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// MESAS: CARGAR
// -----------------------------

async function cargarMesas() {
    try {
        const result = await apiRequest(`${API.reservas}/mesas`);

        mesasList.replaceChildren();

        result.data.forEach(mesa => {
            const row = document.createElement('tr');

            [
                mesa.id,
                mesa.numero,
                mesa.capacidad,
                mesa.estado
            ].forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value ?? '';
                row.appendChild(cell);
            });

            const actions = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.textContent = 'Editar';
            editButton.addEventListener('click', () => {
                editarMesa(mesa);
            });

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.textContent = 'Eliminar';
            deleteButton.addEventListener('click', () => {
                eliminarMesa(mesa.id);
            });

            actions.append(editButton, deleteButton);
            row.appendChild(actions);
            mesasList.appendChild(row);
        });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// MESAS: EDITAR
// -----------------------------

function editarMesa(mesa) {
    mesaEditando = mesa.id;

    document.getElementById('mesa-numero').value = mesa.numero;
    document.getElementById('mesa-capacidad').value = mesa.capacidad;
    document.getElementById('mesa-estado').value = mesa.estado;

    document.getElementById('mesa-submit').textContent =
        'Guardar Cambios';

    mesaForm.scrollIntoView({ behavior: 'smooth' });
}

// -----------------------------
// MESAS: CREAR / ACTUALIZAR
// -----------------------------

mesaForm.addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        numero: document.getElementById('mesa-numero').value,
        capacidad: Number(
            document.getElementById('mesa-capacidad').value
        ),
        estado: document.getElementById('mesa-estado').value
    };

    try {
        if (mesaEditando) {
            await apiRequest(
                `${API.reservas}/mesas/${mesaEditando}`,
                {
                    method: 'PUT',
                    body: data
                }
            );

            showMessage('message', 'Mesa actualizada correctamente');

        } else {
            await apiRequest(`${API.reservas}/mesas`, {
                method: 'POST',
                body: data
            });

            showMessage('message', 'Mesa creada correctamente');
        }

        mesaEditando = null;
        mesaForm.reset();

        document.getElementById('mesa-submit').textContent =
            'Crear Mesa';

        await cargarMesas();
        await cargarMesasSelect();

    } catch (error) {
        showMessage('message', error.message);
    }
});

// -----------------------------
// MESAS: ELIMINAR
// -----------------------------

async function eliminarMesa(id) {
    if (!confirm('¿Deseas eliminar esta mesa?')) return;

    try {
        await apiRequest(`${API.reservas}/mesas/${id}`, {
            method: 'DELETE'
        });

        showMessage('message', 'Mesa eliminada correctamente');

        await cargarMesas();
        await cargarMesasSelect();

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// BOTONES E INICIO
// -----------------------------

document.getElementById('reload-button')
    .addEventListener('click', cargarReservas);

document.getElementById('reload-tables')
    .addEventListener('click', cargarMesas);

async function iniciar() {
    const user = await verifySession();
    if (!user) return;

    await cargarMesasSelect();
    await cargarReservas();
    await cargarMesas();
}

iniciar();
