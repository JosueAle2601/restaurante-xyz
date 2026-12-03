const pedidoForm = document.getElementById('pedido-form');

const selectMesa = document.getElementById('mesa');
const selectProducto = document.getElementById('producto');

const cantidadInput = document.getElementById('cantidad');

const detalleList = document.getElementById('detalle-list');
const totalElement = document.getElementById('total');
const pedidosList = document.getElementById('pedidos-list');

// Productos disponibles y productos agregados al pedido
let productosDisponibles = [];
let detallePedido = [];


// CARGAR MESAS DISPONIBLES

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


// CARGAR PRODUCTOS DISPONIBLES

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


// AGREGAR PRODUCTOS AL DETALLE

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
        item => item.id === productoId
    );

    if (!producto) {

        showMessage('message', 'Producto no disponible');

        return;

    }

    const existente = detallePedido.find(
        item => item.producto_id === productoId
    );

    if (existente) {

        existente.cantidad += cantidad;

        existente.subtotal =
            existente.cantidad * existente.precio_unitario;

    } else {

        detallePedido.push({

            producto_id: producto.id,

            nombre: producto.nombre,

            cantidad: cantidad,

            precio_unitario: Number(producto.precio),

            subtotal: Number(producto.precio) * cantidad

        });

    }

    selectProducto.value = '';

    cantidadInput.value = 1;

    mostrarDetalle();

    showMessage('message', '');

}


// MOSTRAR DETALLE DEL PEDIDO

function mostrarDetalle() {

    detalleList.replaceChildren();

    let total = 0;

    detallePedido.forEach((item, index) => {

        const li = document.createElement('li');

        const subtotal = item.cantidad * item.precio_unitario;

        total += subtotal;

        li.textContent =
            `${item.nombre} | Cantidad: ${item.cantidad} | ` +
            `Precio: $${item.precio_unitario.toFixed(2)} | ` +
            `Subtotal: $${subtotal.toFixed(2)} `;

        const deleteButton = document.createElement('button');

        deleteButton.type = 'button';

        deleteButton.textContent = 'Eliminar';

        deleteButton.addEventListener('click', () => {

            eliminarProductoDetalle(index);

        });

        li.appendChild(deleteButton);

        detalleList.appendChild(li);

    });

    totalElement.textContent = total.toFixed(2);

}


// ELIMINAR PRODUCTO DEL DETALLE

function eliminarProductoDetalle(index) {

    detallePedido.splice(index, 1);

    mostrarDetalle();

}


// REGISTRAR PEDIDO

pedidoForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    if (detallePedido.length === 0) {

        showMessage(
            'message',
            'Debes agregar al menos un producto al pedido'
        );

        return;

    }

    try {

        const data = {

            mesa_id: Number(selectMesa.value),

            fecha: document.getElementById('fecha').value,

            hora: document.getElementById('hora').value + ':00',

            productos: detallePedido.map(item => ({

                producto_id: item.producto_id,

                cantidad: item.cantidad

            }))

        };

        await apiRequest(`${API.pedidos}/pedidos`, {

            method: 'POST',

            body: data

        });

        pedidoForm.reset();

        detallePedido = [];

        mostrarDetalle();

        showMessage(
            'message',
            'Pedido registrado correctamente'
        );

        await cargarMesas();

        await cargarPedidos();

    } catch (error) {

        showMessage('message', error.message);

    }

});


// CARGAR PEDIDOS REGISTRADOS

async function cargarPedidos() {

    try {

        const result = await apiRequest(`${API.pedidos}/pedidos`);

        pedidosList.replaceChildren();

        result.data.forEach(pedido => {

            const row = document.createElement('tr');

            const values = [

                pedido.id,

                pedido.mesa_id,

                pedido.fecha,

                pedido.hora,

                `$${Number(pedido.total).toFixed(2)}`,

                pedido.estado

            ];

            values.forEach(value => {

                const cell = document.createElement('td');

                cell.textContent = value ?? '';

                row.appendChild(cell);

            });

            const actions = document.createElement('td');


            // Consultar detalles

            const detailButton = document.createElement('button');

            detailButton.textContent = 'Ver detalles';

            detailButton.addEventListener('click', () => {

                consultarPedido(pedido.id);

            });

            actions.appendChild(detailButton);


            // Actualizar estado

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

            updateButton.textContent = 'Actualizar estado';

            updateButton.addEventListener('click', () => {

                actualizarEstado(pedido.id, statusSelect.value);

            });

            actions.appendChild(updateButton);


            // Cancelar pedido

            if (pedido.estado === 'pendiente') {

                const cancelButton = document.createElement('button');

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


// CONSULTAR PEDIDO Y SUS DETALLES

async function consultarPedido(id) {

    try {

        const result = await apiRequest(
            `${API.pedidos}/pedidos/${id}`
        );

        const pedido = result.data;

        let mensaje =
            `PEDIDO #${pedido.id}\n\n` +

            `Mesa: ${pedido.mesa_id}\n` +

            `Fecha: ${pedido.fecha}\n` +

            `Hora: ${pedido.hora}\n` +

            `Estado: ${pedido.estado}\n\n` +

            `PRODUCTOS:\n`;

        pedido.detalles.forEach(detalle => {

            mensaje +=

                `${detalle.nombre_producto}\n` +

                `Cantidad: ${detalle.cantidad}\n` +

                `Precio unitario: $${Number(
                    detalle.precio_unitario
                ).toFixed(2)}\n` +

                `Subtotal: $${Number(
                    detalle.subtotal
                ).toFixed(2)}\n\n`;

        });

        mensaje +=
            `TOTAL: $${Number(pedido.total).toFixed(2)}`;

        alert(mensaje);

    } catch (error) {

        showMessage('message', error.message);

    }

}


// ACTUALIZAR ESTADO DEL PEDIDO

async function actualizarEstado(id, estado) {

    if (!confirm(
        `¿Deseas cambiar el estado del pedido #${id} a ${estado}?`
    )) return;

    try {

        await apiRequest(
            `${API.pedidos}/pedidos/${id}/estado`,
            {

                method: 'PATCH',

                body: {

                    estado: estado

                }

            }
        );

        showMessage(
            'message',
            'Estado del pedido actualizado correctamente'
        );

        await cargarPedidos();

    } catch (error) {

        showMessage('message', error.message);

    }

}


// CANCELAR PEDIDO

async function cancelarPedido(id) {

    if (!confirm(
        `¿Deseas cancelar el pedido #${id}?`
    )) return;

    try {

        await apiRequest(
            `${API.pedidos}/pedidos/${id}`,
            {

                method: 'DELETE'

            }
        );

        showMessage(
            'message',
            'Pedido cancelado correctamente'
        );

        await cargarPedidos();

    } catch (error) {

        showMessage('message', error.message);

    }

}


// EVENTOS DE LOS BOTONES

document.getElementById('add-product')
    .addEventListener('click', agregarProducto);

document.getElementById('reload-orders')
    .addEventListener('click', cargarPedidos);


// INICIAR APLICACIÓN

async function iniciar() {

    const user = await verifySession();

    if (!user) return;

    await cargarMesas();

    await cargarProductos();

    await cargarPedidos();

}

iniciar();
