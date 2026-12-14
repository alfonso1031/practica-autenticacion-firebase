const inicio = document.getElementById('inicio');
const sesion = document.getElementById('sesion');
const mensaje = document.getElementById('mensaje');
let auth;

async function consultar(ruta) {
  const token = await auth.currentUser.getIdToken();
  const respuesta = await fetch(ruta, { headers: { Authorization: `Bearer ${token}` } });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.error);
  return datos;
}

async function iniciar() {
  const config = await (await fetch('/api/config')).json();
  firebase.initializeApp({ apiKey: config.apiKey, authDomain: config.authDomain, projectId: config.projectId });
  auth = firebase.auth();
  if (config.emulador) {
    auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
    document.getElementById('modo').textContent = 'Modo de prueba: emulador local de Firebase Authentication.';
  }
  auth.onAuthStateChanged(async usuario => {
    inicio.hidden = Boolean(usuario);
    sesion.hidden = !usuario;
    if (usuario) {
      try {
        const datos = await consultar('/api/perfil');
        document.getElementById('perfil').textContent = `Usuario: ${datos.correo} | Rol: ${datos.rol}`;
      } catch (error) { mensaje.textContent = error.message; }
    }
  });
  document.getElementById('formulario').addEventListener('submit', async evento => {
    evento.preventDefault();
    mensaje.textContent = '';
    try {
      await auth.signInWithEmailAndPassword(document.getElementById('correo').value, document.getElementById('clave').value);
    } catch { mensaje.textContent = 'Correo o contraseña incorrectos.'; }
  });
  document.getElementById('consultar').addEventListener('click', async () => {
    try {
      const datos = await consultar('/api/administracion');
      mensaje.textContent = `${datos.mensaje} ${datos.informe}`;
    } catch (error) { mensaje.textContent = error.message; }
  });
  document.getElementById('salir').addEventListener('click', async () => {
    await auth.signOut();
    mensaje.textContent = 'Sesión cerrada.';
    document.getElementById('clave').value = '';
  });
}
iniciar().catch(() => { mensaje.textContent = 'No se pudo iniciar la aplicación.'; });
