@echo off
setlocal

title Instalador - Restaurante Microservices

echo.
echo ==========================================
echo    INSTALADOR DEL SISTEMA RESTAURANTE
echo ==========================================
echo.


REM 1. VERIFICAR PHP

echo [1/5] Verificando PHP...

where php >nul 2>&1

if errorlevel 1 (
    echo ERROR: PHP no esta instalado o no esta en PATH.
    echo Instala PHP antes de continuar.
    pause
    exit /b 1
)

php -v


REM 2. VERIFICAR COMPOSER

echo.
echo [2/5] Verificando Composer...

where composer >nul 2>&1

if errorlevel 1 (
    echo ERROR: Composer no esta instalado o no esta en PATH.
    echo Descarga Composer desde:
    echo https://getcomposer.org/download/
    pause
    exit /b 1
)

call composer --version


REM 3. VERIFICAR PDO MYSQL

echo.
echo [3/5] Verificando extension PDO MySQL...

php -m | findstr /I /C:"pdo_mysql" >nul

if errorlevel 1 (
    echo ERROR: La extension pdo_mysql no esta habilitada.
    echo Revisa tu configuracion de PHP.
    pause
    exit /b 1
)

echo Extension pdo_mysql encontrada.


REM 4. CONFIGURAR MICROSERVICIOS

echo.
echo [4/5] Instalando dependencias...

for %%S in (ms-auth ms-reservas ms-productos ms-pedidos) do (
    call :install_service %%S
    if errorlevel 1 (
        echo.
        echo ERROR al configurar %%S.
        pause
        exit /b 1
    )
)


REM 5. FINALIZAR

echo.
echo ==========================================
echo INSTALACION COMPLETADA
echo ==========================================
echo.
echo IMPORTANTE:
echo.
echo 1. Configura los archivos .env.
echo 2. Verifica que MySQL este funcionando.
echo 3. Comprueba que las bases de datos existan.
echo 4. Ejecuta los microservicios en sus puertos.
echo.
echo Puertos:
echo ms-auth       8001
echo ms-reservas   8002
echo ms-productos  8003
echo ms-pedidos    8004
echo.
echo Para iniciar los servicios ejecuta start-services.bat
echo.

pause
exit /b 0


REM ==========================================
REM FUNCION PARA INSTALAR CADA MICROSERVICIO
REM ==========================================

:install_service

echo.
echo ------------------------------------------
echo Configurando %1
echo ------------------------------------------

set "SERVICE_DIR=%~dp0back\%~1"

if not exist "%SERVICE_DIR%\composer.json" (
    echo ERROR: No se encontro composer.json en %SERVICE_DIR%
    exit /b 1
)

pushd "%SERVICE_DIR%"

REM Crear .env si no existe

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo Archivo .env creado.
    ) else (
        echo ERROR: No existe .env.example
        popd
        exit /b 1
    )
) else (
    echo El archivo .env ya existe. Se conserva.
)

REM Instalar dependencias

call composer install

if errorlevel 1 (
    echo ERROR instalando dependencias de %1
    popd
    exit /b 1
)

echo %1 configurado correctamente.

popd

exit /b 0
