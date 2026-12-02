@echo off
setlocal
cd /d "%~dp0.."

where java >nul 2>&1 || (echo [X] Falta Java 21. Instala Temurin 21: https://adoptium.net & pause & exit /b 1)
where node >nul 2>&1 || (echo [X] Falta Node.js 20+. Instalalo desde https://nodejs.org & pause & exit /b 1)

echo Arrancando backend en http://localhost:8080 ...
start "KlassRoom API" cmd /k "cd backend && mvnw.cmd spring-boot:run"

if not exist frontend\node_modules (
  echo Instalando dependencias del frontend ^(solo la primera vez^)...
  pushd frontend
  call npm install
  popd
)

echo Arrancando frontend en http://localhost:5173 ...
start "KlassRoom Web" cmd /k "cd frontend && npm run dev"

echo Esperando a que arranque...
timeout /t 25 /nobreak >nul
start http://localhost:5173
echo.
echo Listo. Cierra las dos ventanas negras para detener KlassRoom.
echo Demo: profe@klassroom.dev / ana@klassroom.dev  -  contrasena: klassroom123
