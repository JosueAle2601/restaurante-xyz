@echo off

title Restaurante XYZ - Microservicios

echo Iniciando microservicios...

start "MS AUTH - 8001" cmd /k "cd /d "%~dp0back\ms-auth" && php -S localhost:8001 -t public"

timeout /t 2 /nobreak >nul

start "MS RESERVAS - 8002" cmd /k "cd /d "%~dp0back\ms-reservas" && php -S localhost:8002 -t public"

timeout /t 2 /nobreak >nul

start "MS PRODUCTOS - 8003" cmd /k "cd /d "%~dp0back\ms-productos" && php -S localhost:8003 -t public"

timeout /t 2 /nobreak >nul

start "MS PEDIDOS - 8004" cmd /k "cd /d "%~dp0back\ms-pedidos" && php -S localhost:8004 -t public"

echo.
echo Los cuatro microservicios fueron iniciados.
echo.
echo AUTH:       http://localhost:8001
echo RESERVAS:   http://localhost:8002
echo PRODUCTOS:  http://localhost:8003
echo PEDIDOS:    http://localhost:8004
echo.

pause