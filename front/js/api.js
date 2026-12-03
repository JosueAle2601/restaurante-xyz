const API = {
    auth: 'http://localhost:8001/api/v1/auth',
    reservas: 'http://localhost:8002/api/v1',
    productos: 'http://localhost:8003/api/v1',
    pedidos: 'http://localhost:8004/api/v1'
};

// Obtener token
function getToken() {
    return sessionStorage.getItem('auth_token');
}

// Guardar token
function saveToken(token) {
    sessionStorage.setItem('auth_token', token);
}

// Eliminar token
function removeToken() {
    sessionStorage.removeItem('auth_token');
}

// Petición HTTP común
async function apiRequest(url, options = {}) {

    const token = getToken();

    const headers = {
        'Accept': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.body && typeof options.body !== 'string') {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.body);
    }

    let response;

    try {
        response = await fetch(url, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error('No fue posible conectar con el servidor');
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error('El servidor devolvió una respuesta inválida');
    }

    if (response.status === 401) {
        removeToken();
        window.location.href = 'index.html';

        throw new Error('Sesión expirada o no autorizada');
    }

    if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Ocurrió un error');
    }

    return result;
}

// Verificar sesión
async function verifySession() {

    const token = getToken();

    if (!token) {
        window.location.href = 'index.html';
        return null;
    }

    try {

        const result = await apiRequest(`${API.auth}/me`);

        return result.data;

    } catch (error) {

        removeToken();
        window.location.href = 'index.html';

        return null;
    }
}

// Cerrar sesión
async function logout() {

    try {
        await apiRequest(`${API.auth}/logout`, {
            method: 'POST'
        });
    } finally {
        removeToken();
        window.location.href = 'index.html';
    }
}

// Mostrar mensajes
function showMessage(elementId, message) {

    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = message;
    }
}
