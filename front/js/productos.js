
const categoriaForm = document.getElementById('categoria-form');
const productoForm = document.getElementById('producto-form');

const categoriasList = document.getElementById('categorias-list');
const productosList = document.getElementById('productos-list');

const categoriaSelect = document.getElementById('producto-categoria');

let categoriaEditando = null;
let productoEditando = null;

// -----------------------------
// CATEGORÍAS: CARGAR
// -----------------------------

async function cargarCategorias() {
    try {
        const result = await apiRequest(`${API.productos}/categorias`);

        categoriasList.replaceChildren();

        categoriaSelect.innerHTML =
            '<option value="">Seleccione una categoría</option>';

        result.data.forEach(categoria => {
            const item = document.createElement('li');

            const description = document.createElement('span');
            description.textContent =
                `${categoria.nombre} - ${categoria.descripcion ?? ''}`;

            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.textContent = 'Editar';
            editButton.addEventListener('click', () => {
                editarCategoria(categoria);
            });

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.textContent = 'Eliminar';
            deleteButton.addEventListener('click', () => {
                eliminarCategoria(categoria.id);
            });

            const actions = document.createElement('div');
			actions.classList.add('category-actions');

			actions.appendChild(editButton);
			actions.appendChild(deleteButton);

			item.appendChild(description);
			item.appendChild(actions);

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

// -----------------------------
// CATEGORÍAS: EDITAR
// -----------------------------

function editarCategoria(categoria) {
    categoriaEditando = categoria.id;

    document.getElementById('categoria-nombre').value =
        categoria.nombre;

    document.getElementById('categoria-descripcion').value =
        categoria.descripcion || '';

    document.getElementById('categoria-submit').textContent =
        'Guardar Cambios';

    categoriaForm.scrollIntoView({ behavior: 'smooth' });
}

// -----------------------------
// CATEGORÍAS: CREAR / ACTUALIZAR
// -----------------------------

categoriaForm.addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        nombre: document.getElementById('categoria-nombre').value,
        descripcion:
            document.getElementById('categoria-descripcion').value
    };

    try {
        if (categoriaEditando) {
            await apiRequest(
                `${API.productos}/categorias/${categoriaEditando}`,
                {
                    method: 'PUT',
                    body: data
                }
            );

            showMessage('message', 'Categoría actualizada correctamente');

        } else {
            await apiRequest(`${API.productos}/categorias`, {
                method: 'POST',
                body: data
            });

            showMessage('message', 'Categoría creada correctamente');
        }

        categoriaEditando = null;
        categoriaForm.reset();

        document.getElementById('categoria-submit').textContent =
            'Crear Categoría';

        await cargarCategorias();
        await cargarProductos();

    } catch (error) {
        showMessage('message', error.message);
    }
});

// -----------------------------
// CATEGORÍAS: ELIMINAR
// -----------------------------

async function eliminarCategoria(id) {
    if (!confirm('¿Deseas eliminar esta categoría?')) return;

    try {
        await apiRequest(`${API.productos}/categorias/${id}`, {
            method: 'DELETE'
        });

        showMessage('message', 'Categoría eliminada correctamente');

        await cargarCategorias();

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// PRODUCTOS: CARGAR
// -----------------------------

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
                `$${Number(producto.precio).toFixed(2)}`,
                producto.categoria?.nombre ?? '',
                producto.disponible ? 'Sí' : 'No'
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actions = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.textContent = 'Editar';
            editButton.addEventListener('click', () => {
                editarProducto(producto);
            });

            const availabilityButton = document.createElement('button');
            availabilityButton.type = 'button';
            availabilityButton.textContent =
                producto.disponible ? 'Desactivar' : 'Activar';

            availabilityButton.addEventListener('click', () => {
                cambiarDisponibilidad(producto);
            });

            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.textContent = 'Eliminar';
            deleteButton.addEventListener('click', () => {
                eliminarProducto(producto.id);
            });

            actions.append(editButton, availabilityButton, deleteButton);

            row.appendChild(actions);
            productosList.appendChild(row);
        });

    } catch (error) {
        showMessage('message', error.message);
    }
}

// -----------------------------
// PRODUCTOS: EDITAR
// -----------------------------

function editarProducto(producto) {
    productoEditando = producto.id;

    document.getElementById('producto-nombre').value =
        producto.nombre;

    document.getElementById('producto-descripcion').value =
        producto.descripcion || '';

    document.getElementById('producto-precio').value =
        Number(producto.precio);

    categoriaSelect.value = producto.categoria_id;

    document.getElementById('producto-submit').textContent =
        'Guardar Cambios';

    productoForm.scrollIntoView({ behavior: 'smooth' });
}

// -----------------------------
// PRODUCTOS: CREAR / ACTUALIZAR
// -----------------------------

productoForm.addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        nombre: document.getElementById('producto-nombre').value,
        descripcion:
            document.getElementById('producto-descripcion').value,
        precio: Number(
            document.getElementById('producto-precio').value
        ),
        categoria_id: Number(categoriaSelect.value)
    };

    try {
        if (productoEditando) {
            await apiRequest(
                `${API.productos}/productos/${productoEditando}`,
                {
                    method: 'PUT',
                    body: data
                }
            );

            showMessage('message', 'Producto actualizado correctamente');

        } else {
            data.disponible = true;

            await apiRequest(`${API.productos}/productos`, {
                method: 'POST',
                body: data
            });

            showMessage('message', 'Producto registrado correctamente');
        }

        productoEditando = null;
        productoForm.reset();

        document.getElementById('producto-submit').textContent =
            'Registrar Producto';

        await cargarProductos();

    } catch (error) {
        showMessage('message', error.message);
    }
});

// -----------------------------
// PRODUCTOS: DISPONIBILIDAD
// -----------------------------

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

// -----------------------------
// PRODUCTOS: ELIMINAR
// -----------------------------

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

// -----------------------------
// BOTONES E INICIO
// -----------------------------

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
