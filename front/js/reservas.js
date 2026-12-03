const formReserva = document.getElementById('reserva-form');
const listaReservas = document.getElementById('reservas-list');
const selectMesa = document.getElementById('mesa');

async function cargarMesas() {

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
                reserva.estado
            ];

            values.forEach(value => {

                const cell = document.createElement('td');

                cell.textContent = value ?? '';

                row.appendChild(cell);

            });

            const actionCell = document.createElement('td');

            if (['pendiente', 'confirmada'].includes(reserva.estado)) {

                const button = document.createElement('button');

                button.textContent = 'Cancelar';

                button.addEventListener('click', () => {
                    cancelarReserva(reserva.id);
                });

                actionCell.appendChild(button);

            }

            row.appendChild(actionCell);

            listaReservas.appendChild(row);

        });

    } catch (error) {

        showMessage('message', error.message);

    }
}

formReserva.addEventListener('submit', async (event) => {

    event.preventDefault();

    try {

        const data = {
            nombre_cliente: document.getElementById('nombre').value,
            telefono_cliente: document.getElementById('telefono').value,
            cantidad_personas: Number(document.getElementById('personas').value),
            fecha: document.getElementById('fecha').value,
            hora: document.getElementById('hora').value + ':00',
            mesa_id: Number(selectMesa.value),
            observaciones: document.getElementById('observaciones').value
        };

        await apiRequest(`${API.reservas}/reservas`, {
            method: 'POST',
            body: data
        });

        formReserva.reset();

        showMessage('message', 'Reserva registrada correctamente');

        await cargarReservas();
        await cargarMesas();

    } catch (error) {

        showMessage('message', error.message);

    }

});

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

document.getElementById('reload-button')
    .addEventListener('click', cargarReservas);

async function iniciar() {

    const user = await verifySession();

    if (!user) return;

    await cargarMesas();
    await cargarReservas();

}

iniciar();
