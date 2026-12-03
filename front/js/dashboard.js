document.addEventListener('DOMContentLoaded', async () => {

    const user = await verifySession();

    if (!user) return;

    document.getElementById('welcome').textContent =
        `Bienvenido, ${user.nombre}`;

    document.getElementById('nombre').textContent = user.nombre;
    document.getElementById('usuario').textContent = user.usuario;
    document.getElementById('correo').textContent = user.correo ?? '';
    document.getElementById('rol').textContent = user.rol;

});

document.getElementById('logout-button')
    .addEventListener('click', logout);
