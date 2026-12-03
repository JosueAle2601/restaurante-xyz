const categoriaForm = document.getElementById('categoria-form');
const productoForm = document.getElementById('producto-form');

const categoriasList = document.getElementById('categorias-list');
const productosList = document.getElementById('productos-list');

const categoriaSelect = document.getElementById('producto-categoria');

async function cargarCategorias() {

    try {

        const result = await apiRequest(`${API.productos}/categorias`);

        categoriasList.replaceChildren();

        categoriaSelect.innerHTML =
            '<option value="">Seleccione una categoría</option>';

        result.data.forEach(categoria => {

            const item = document.createElement('li');

            item.textContent =
                `${categoria.nombre} - ${categoria.descripcion ?? ''}`;

            categoriasList.appendChild(item);

            const option = document.createElement('option');

            option.value = categoria.id;
            option.textContent = categoria.nombre;

            categoriaSelect.appendChild(option);

        });

    } catch (error) {

        showMessage('message', error.message);

    }

}

async function cargarProductos() {

    try {

        const result = await apiRequest(`${API.productos}/productos`);

        productosList.replaceChildren();

        result.data.forEach(producto => {

            const row = document.createElement('tr');

            const values = [
                producto.id,
                producto.nombre,
                producto.descripcion ?? '',
                producto.precio,
                producto.categoria?.nombre ?? '',
                producto.disponible ? 'Sí' : 'No'
            ];

            values.forEach(value => {

                const cell = document.createElement('td');

                cell.textContent = value;

                row.appendChild(cell);

            });

            const actions = document.createElement('td');

            const availabilityButton = document.createElement('button');

            availabilityButton.textContent =
                producto.disponible ? 'Desactivar' : 'Activar';

            availabilityButton.addEventListener('click', () => {
                cambiarDisponibilidad(producto);
            });

            const deleteButton = document.createElement('button');

            deleteButton.textContent = 'Eliminar';

            deleteButton.addEventListener('click', () => {
                eliminarProducto(producto.id);
            });

            actions.appendChild(availabilityButton);
            actions.appendChild(deleteButton);

            row.appendChild(actions);

            productosList.appendChild(row);

        });

    } catch (error) {

        showMessage('message', error.message);

    }

}

// Crear categoría
categoriaForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    try {

        await apiRequest(`${API.productos}/categorias`, {

            method: 'POST',

            body: {
                nombre: document.getElementById('categoria-nombre').value,
                descripcion: document.getElementById('categoria-descripcion').value
            }

        });

        categoriaForm.reset();

        showMessage('message', 'Categoría creada correctamente');

        await cargarCategorias();

    } catch (error) {

        showMessage('message', error.message);

    }

});

// Crear producto
productoForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    try {

        const data = {
            nombre: document.getElementById('producto-nombre').value,
            descripcion: document.getElementById('producto-descripcion').value,
            precio: Number(document.getElementById('producto-precio').value),
            disponible: true,
            categoria_id: Number(categoriaSelect.value)
        };

        await apiRequest(`${API.productos}/productos`, {

            method: 'POST',

            body: data

        });

        productoForm.reset();

        showMessage('message', 'Producto registrado correctamente');

        await cargarProductos();

    } catch (error) {

        showMessage('message', error.message);

    }

});

// Activar o desactivar producto
async function cambiarDisponibilidad(producto) {

    try {

        await apiRequest(`${API.productos}/productos/${producto.id}`, {

            method: 'PUT',

            body: {
                disponible: !producto.disponible
            }

        });

        showMessage('message', 'Disponibilidad actualizada');

        await cargarProductos();

    } catch (error) {

        showMessage('message', error.message);

    }

}

// Eliminar producto
async function eliminarProducto(id) {

    if (!confirm('¿Deseas eliminar este producto?')) return;

    try {

        await apiRequest(`${API.productos}/productos/${id}`, {

            method: 'DELETE'

        });

        showMessage('message', 'Producto eliminado correctamente');

        await cargarProductos();

    } catch (error) {

        showMessage('message', error.message);

    }

}

document.getElementById('reload-categories')
    .addEventListener('click', cargarCategorias);

document.getElementById('reload-products')
    .addEventListener('click', cargarProductos);

async function iniciar() {

    const user = await verifySession();

    if (!user) return;

    await cargarCategorias();
    await cargarProductos();

}

iniciar();
