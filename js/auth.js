// js/auth.js

async function handleLoginSubmit(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const btnSubmit = document.getElementById('btnSubmit');
    const btnText = document.getElementById('btnText');
    const btnLoader = document.getElementById('btnLoader');

    // Estado de carga visual
    if (btnSubmit) btnSubmit.disabled = true;
    if (btnText) btnText.textContent = "Verificando...";
    if (btnLoader) btnLoader.classList.remove('hidden');

    try {
        // Petición POST orientada a la URL de tu config.js
        const response = await fetch(CONFIG.API_URL, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                action: 'login', // Asegúrate de que tu Code.gs intercepte esta acción
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (data.status === 'success') {
            // Guardar datos de sesión en el navegador
            const sessionData = {
                token: data.token,
                role: data.role, // 'Administrador', 'Supervisor' o 'Taller'
                email: email,
                taller: data.tallerAsociado || 'N/A',
                expiresAt: Date.now() + (4 * 60 * 60 * 1000) // Expiración en 4 horas
            };
            localStorage.setItem('fleet360_session', JSON.stringify(sessionData));
            
            Swal.fire({
                icon: 'success',
                title: '¡Acceso Autorizado!',
                text: `Bienvenido, rol: ${data.role}`,
                timer: 1500,
                showConfirmButton: false,
                background: '#1e293b',
                color: '#fff'
            });
            
            // Redirección condicional basada en tu estructura de archivos de image_9e85a2.png
            setTimeout(() => {
                if (data.role === 'Taller') {
                    window.location.href = 'dashboard-taller.html';
                } else {
                    // Administrador y Supervisor comparten el dashboard administrativo principal
                    window.location.href = 'dashboard-admin.html';
                }
            }, 1500);

        } else {
            throw new Error(data.message || 'Credenciales inválidas o usuario inactivo.');
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Error de Inicio de Sesión',
            text: error.message,
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#2563eb'
        });
        
        // Restaurar estado del botón
        if (btnSubmit) btnSubmit.disabled = false;
        if (btnText) btnText.textContent = "Iniciar Sesión";
        if (btnLoader) btnLoader.classList.add('hidden');
    }
}

// Middleware de protección de rutas para añadir al inicio de tus dashboards
function checkDashboardProtection() {
    const session = localStorage.getItem('fleet360_session');
    const currentPage = window.location.pathname.split('/').pop();

    if (!session) {
        window.location.href = 'index.html';
        return;
    }

    const sessionData = JSON.parse(session);
    if (Date.now() > sessionData.expiresAt) {
        localStorage.removeItem('fleet360_session');
        window.location.href = 'index.html';
        return;
    }

    // Evitar que un rol 'Taller' entre al dashboard de admin por URL externa
    if (currentPage === 'dashboard-admin.html' && sessionData.role === 'Taller') {
        window.location.href = 'dashboard-taller.html';
    }
    // Evitar que un 'Administrador' entre al dashboard resumido de taller
    if (currentPage === 'dashboard-taller.html' && sessionData.role !== 'Taller') {
        window.location.href = 'dashboard-admin.html';
    }
}