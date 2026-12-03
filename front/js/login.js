const form = document.getElementById('login-form');

form.addEventListener('submit', async (event) => {

    event.preventDefault();

    const usuario = document.getElementById('usuario').value;
    const contrasena = document.getElementById('contrasena').value;

    try {

        const result = await apiRequest(`${API.auth}/login`, {
            method: 'POST',
            body: {
                usuario,
                contrasena
            }
        });

        saveToken(result.data.token);

        window.location.href = 'dashboard.html';

    } catch (error) {

        showMessage('message', error.message);

    }

});

// Si ya existe una sesión, ir al panel
if (getToken()) {
    verifySession().then(user => {
        if (user) {
            window.location.href = 'dashboard.html';
        }
    });
}
