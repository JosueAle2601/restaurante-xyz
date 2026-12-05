
const pedidoForm = document.getElementById('pedido-form');

const selectMesa = document.getElementById('mesa');
const selectProducto = document.getElementById('producto');
const cantidadInput = document.getElementById('cantidad');

const detalleList = document.getElementById('detalle-list');
const totalElement = document.getElementById('total');
const pedidosList = document.getElementById('pedidos-list');

const detailsPlaceholder = document.getElementById('details-placeholder');
const detailsContent = document.getElementById('details-content');
const orderDetailsList = document.getElementById('order-details-list');

let productosDisponibles = [];
let detallePedido = [];
let pedidoEditando = null;

// -----------------------------
// MESAS
// -----------------------------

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

// -----------------------------
// PRODUCTOS
// -----------------------------

async function cargarProductos() {
    try {
        const result = await apiRequest(`${API.productos}/productos`);

        productosDisponibles = result.data.filter(
            producto => producto.disponible
        );

        selectProducto.innerHTML =
            '<option value="">Seleccione un producto</option>';

        productosDisponibles.forEach(producto => {
            const option = document.createElement('option');
            option.value = producto.id;
            option.textContent =
                `${producto.nombre} - $${Number(producto.precio).toFixed(2)}`;

            selectProducto.appendChild(option);
        });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// AGREGAR PRODUCTOS
// -----------------------------

function agregarProducto() {
    const productoId = Number(selectProducto.value);
    const cantidad = Number(cantidadInput.value);

    if (!productoId) {
        showMessage('message', 'Selecciona un producto');
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        showMessage('message', 'La cantidad debe ser mayor que cero');
        return;
    }

    const producto = productosDisponibles.find(
        item => Number(item.id) === productoId
    );

    if (!producto) {
        showMessage('message', 'Producto no disponible');
        return;
    }

    const existente = detallePedido.find(
        item => Number(item.producto_id) === productoId
    );

    if (existente) {
        existente.cantidad += cantidad;
    } else {
        detallePedido.push({
            producto_id: producto.id,
            nombre: producto.nombre,
            cantidad,
            precio_unitario: Number(producto.precio)
        });
    }

    selectProducto.value = '';
    cantidadInput.value = 1;

    mostrarDetalle();
}

// -----------------------------
// MOSTRAR DETALLE DEL FORMULARIO
// -----------------------------

function mostrarDetalle() {
    detalleList.replaceChildren();

    let total = 0;

    detallePedido.forEach((item, index) => {
        const li = document.createElement('li');

        const nombre = item.nombre || item.nombre_producto;
        const subtotal = Number(item.cantidad) *
            Number(item.precio_unitario);

        total += subtotal;

        li.appendChild(document.createTextNode(
            `${nombre} | Cantidad: ${item.cantidad} | ` +
            `Precio: $${Number(item.precio_unitario).toFixed(2)} | ` +
            `Subtotal: $${subtotal.toFixed(2)} `
        ));

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.textContent = 'Eliminar';

        deleteButton.addEventListener('click', () => {
            detallePedido.splice(index, 1);
            mostrarDetalle();
        });

        li.appendChild(deleteButton);
        detalleList.appendChild(li);
    });

    totalElement.textContent = total.toFixed(2);
}

// -----------------------------
// REGISTRAR / ACTUALIZAR PEDIDO
// -----------------------------

pedidoForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (detallePedido.length === 0) {
        showMessage('message', 'Debes agregar al menos un producto');
        return;
    }

    const data = {
        mesa_id: Number(selectMesa.value),
        fecha: document.getElementById('fecha').value,
        hora: document.getElementById('hora').value + ':00',
        productos: detallePedido.map(item => ({
            producto_id: Number(item.producto_id),
            cantidad: Number(item.cantidad)
        }))
    };

    try {
        if (pedidoEditando) {
            await apiRequest(
                `${API.pedidos}/pedidos/${pedidoEditando}`,
                {
                    method: 'PUT',
                    body: data
                }
            );

            showMessage('message', 'Pedido actualizado correctamente');

        } else {
            await apiRequest(`${API.pedidos}/pedidos`, {
                method: 'POST',
                body: data
            });

            showMessage('message', 'Pedido registrado correctamente');
        }

        cancelarEdicionPedido();

        await cargarMesas();
        await cargarPedidos();

    } catch (error) {
        showMessage('message', error.message);
    }
});

// -----------------------------
// CARGAR PEDIDOS
// -----------------------------

async function cargarPedidos() {
    try {
        const result = await apiRequest(`${API.pedidos}/pedidos`);

        pedidosList.replaceChildren();

        result.data.forEach(pedido => {
            const row = document.createElement('tr');

            [
                pedido.id,
                pedido.mesa_id,
                pedido.fecha,
                pedido.hora,
                `$${Number(pedido.total).toFixed(2)}`,
                pedido.estado
            ].forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value ?? '';
                row.appendChild(cell);
            });

            const actions = document.createElement('td');

            const detailButton = document.createElement('button');
            detailButton.type = 'button';
            detailButton.textContent = 'Ver detalles';
            detailButton.addEventListener('click', () => {
                consultarPedido(pedido.id);
            });

            actions.appendChild(detailButton);

            if (pedido.estado === 'pendiente') {
                const editButton = document.createElement('button');
                editButton.type = 'button';
                editButton.textContent = 'Editar';
                editButton.addEventListener('click', () => {
                    editarPedido(pedido.id);
                });

                actions.appendChild(editButton);
            }

            const statusSelect = document.createElement('select');

            const estados = [
                { value: 'pendiente', label: 'Pendiente' },
                { value: 'en_preparacion', label: 'En preparación' },
                { value: 'entregado', label: 'Entregado' },
                { value: 'pagado', label: 'Pagado' },
                { value: 'cancelado', label: 'Cancelado' }
            ];

            estados.forEach(estado => {
                const option = document.createElement('option');
                option.value = estado.value;
                option.textContent = estado.label;
                statusSelect.appendChild(option);
            });

            statusSelect.value = pedido.estado;
            actions.appendChild(statusSelect);

            const updateButton = document.createElement('button');
            updateButton.type = 'button';
            updateButton.textContent = 'Actualizar estado';
            updateButton.addEventListener('click', () => {
                actualizarEstado(pedido.id, statusSelect.value);
            });

            actions.appendChild(updateButton);

            if (pedido.estado === 'pendiente') {
                const cancelButton = document.createElement('button');
                cancelButton.type = 'button';
                cancelButton.textContent = 'Cancelar pedido';
                cancelButton.addEventListener('click', () => {
                    cancelarPedido(pedido.id);
                });

                actions.appendChild(cancelButton);
            }

            row.appendChild(actions);
            pedidosList.appendChild(row);
        });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// CONSULTAR DETALLES EN LA PÁGINA
// -----------------------------

async function consultarPedido(id) {
    try {
        const result = await apiRequest(`${API.pedidos}/pedidos/${id}`);
        const pedido = result.data;

        document.getElementById('detail-order-id').textContent =
            `#${pedido.id}`;

        document.getElementById('detail-order-table').textContent =
            pedido.mesa_id;

        document.getElementById('detail-order-date').textContent =
            pedido.fecha;

        document.getElementById('detail-order-time').textContent =
            pedido.hora;

        document.getElementById('detail-order-status').textContent =
            pedido.estado;

        document.getElementById('detail-order-total').textContent =
            Number(pedido.total).toFixed(2);

        orderDetailsList.replaceChildren();

        pedido.detalles.forEach(detalle => {
            const row = document.createElement('tr');

            const values = [
                detalle.nombre_producto,
                detalle.cantidad,
                `$${Number(detalle.precio_unitario).toFixed(2)}`,
                `$${Number(detalle.subtotal).toFixed(2)}`
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            orderDetailsList.appendChild(row);
        });

        detailsPlaceholder.hidden = true;
        detailsContent.hidden = false;

        document.getElementById('order-details-section')
            .scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// EDITAR PEDIDO PENDIENTE
// -----------------------------

async function editarPedido(id) {
    try {
        const result = await apiRequest(`${API.pedidos}/pedidos/${id}`);
        const pedido = result.data;

        if (pedido.estado !== 'pendiente') {
            showMessage(
                'message',
                'Solo se pueden editar pedidos pendientes'
            );
            return;
        }

        pedidoEditando = pedido.id;

        // Cargar las mesas disponibles.
        await cargarMesas();

        // Incluir la mesa actual aunque no aparezca como disponible.
        const mesaActual = Number(pedido.mesa_id);

        if (
            !Array.from(selectMesa.options).some(
                option => Number(option.value) === mesaActual
            )
        ) {
            const option = document.createElement('option');
            option.value = mesaActual;
            option.textContent = `Mesa ${mesaActual}`;
            selectMesa.appendChild(option);
        }

        selectMesa.value = mesaActual;

        document.getElementById('fecha').value = pedido.fecha;
        document.getElementById('hora').value =
            pedido.hora.substring(0, 5);

        detallePedido = pedido.detalles.map(detalle => ({
            producto_id: Number(detalle.producto_id),
            nombre: detalle.nombre_producto,
            cantidad: Number(detalle.cantidad),
            precio_unitario: Number(detalle.precio_unitario)
        }));

        mostrarDetalle();

        pedidoForm.querySelector('button[type="submit"]').textContent =
            'Guardar Cambios';

        document.getElementById('cancel-edit-order').hidden = false;

        pedidoForm.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// CANCELAR MODO EDICIÓN
// -----------------------------

function cancelarEdicionPedido() {
    pedidoEditando = null;
    detallePedido = [];

    pedidoForm.reset();
    mostrarDetalle();

    pedidoForm.querySelector('button[type="submit"]').textContent =
        'Registrar Pedido';

    document.getElementById('cancel-edit-order').hidden = true;
}

// -----------------------------
// ACTUALIZAR ESTADO
// -----------------------------

async function actualizarEstado(id, estado) {
    if (!confirm(
        `¿Deseas cambiar el estado del pedido #${id} a ${estado}?`
    )) return;

    try {
        await apiRequest(`${API.pedidos}/pedidos/${id}/estado`, {
            method: 'PATCH',
            body: { estado }
        });

        showMessage('message', 'Estado actualizado correctamente');

        await cargarPedidos();

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// CANCELAR PEDIDO
// -----------------------------

async function cancelarPedido(id) {
    if (!confirm(`¿Deseas cancelar el pedido #${id}?`)) return;

    try {
        await apiRequest(`${API.pedidos}/pedidos/${id}`, {
            method: 'DELETE'
        });

        showMessage('message', 'Pedido cancelado correctamente');

        await cargarPedidos();

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// EVENTOS E INICIO
// -----------------------------

document.getElementById('add-product')
    .addEventListener('click', agregarProducto);

document.getElementById('reload-orders')
    .addEventListener('click', cargarPedidos);

document.getElementById('cancel-edit-order')
    .addEventListener('click', cancelarEdicionPedido);

async function iniciar() {
    const user = await verifySession();
    if (!user) return;

    await cargarMesas();
    await cargarProductos();
    await cargarPedidos();
}

iniciar();
