Sistema de Restaurante — Microservicios
Descripción:

Sistema de gestión de restaurante desarrollado mediante una arquitectura de microservicios utilizando PHP, Slim Framework, Eloquent ORM y MySQL.



Tecnologías:
PHP
Slim Framework 4
Illuminate Database (Eloquent ORM)
MySQL
Composer
HTML
JavaScript
Visual Studio Code
REST Client



Requisitos:
PHP con extensión PDO MySQL habilitada.
Composer.
MySQL y phpMyAdmin.
Visual Studio Code.
Extensión REST Client.



Instalación:
Clonar el repositorio.
Ejecutar install.bat.
Configurar los archivos .env.
Importar las bases de datos proporcionadas para el proyecto.
Ejecutar start-services.bat.



Autenticación:

El microservicio ms-auth centraliza la autenticación.

Los demás microservicios utilizan el middleware AuthMiddleware.php para validar los tokens mediante:

GET http://localhost:8001/api/v1/auth/verify

Las solicitudes protegidas deben incluir:

Authorization: Bearer TOKEN



Puertos:
Autenticación: 8001
Reservas: 8002
Productos: 8003
Pedidos: 8004



Ejecución:

Ejecutar start-services.bat para iniciar los cuatro servicios en un entorno local.



Convenciones:
Prefijo de rutas: /api/v1.
Respuestas en formato JSON.
Autenticación mediante Bearer Token.
Una base de datos independiente por microservicio.
Uso de variables de entorno para las credenciales.