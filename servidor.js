const express = require('express');
const admin = require('firebase-admin');
const path = require('path');

const app = express();
const proyecto = process.env.GCLOUD_PROJECT || 'demo-autenticacion';
const emulador = Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
admin.initializeApp({ projectId: proyecto });

// Estos usuarios solo se crean en el emulador local, nunca en Firebase real.
async function prepararUsuarios() {
  for (let intento = 0; intento < 120; intento++) {
    try {
      for (const usuario of [
        { email: 'estudiante@ejemplo.com', password: process.env.PRACTICA_CLAVE_ESTUDIANTE, rol: 'estudiante' },
        { email: 'admin@ejemplo.com', password: process.env.PRACTICA_CLAVE_ADMINISTRADOR, rol: 'administrador' },
      ]) {
        if (!usuario.password) throw new Error('Ejecuta configurar-demo.ps1 antes de iniciar el emulador.');
        let cuenta;
        try { cuenta = await admin.auth().getUserByEmail(usuario.email); }
        catch (error) {
          if (error.code !== 'auth/user-not-found') throw error;
          cuenta = await admin.auth().createUser({ email: usuario.email, password: usuario.password });
        }
        await admin.auth().setCustomUserClaims(cuenta.uid, { rol: usuario.rol });
      }
      console.log('Usuarios de prueba preparados en el emulador');
      return;
    } catch (error) {
      if (intento === 119) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

app.get('/api/config', (req, res) => res.json({
  apiKey: process.env.FIREBASE_WEB_API_KEY || 'clave-de-prueba',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || `${proyecto}.firebaseapp.com`,
  projectId: proyecto,
  emulador,
}));
app.use('/firebase', express.static(path.join(__dirname, 'node_modules/firebase')));
app.use(express.static(path.join(__dirname, 'public')));

async function verificarSesion(req, res, next) {
  const encabezado = req.headers.authorization || '';
  if (!encabezado.startsWith('Bearer ')) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  try {
    req.usuario = await admin.auth().verifyIdToken(encabezado.slice(7));
    next();
  } catch {
    return res.status(401).json({ error: 'La sesión no es válida.' });
  }
}

app.get('/api/perfil', verificarSesion, (req, res) => {
  res.json({ correo: req.usuario.email, rol: req.usuario.rol || 'estudiante' });
});

app.get('/api/administracion', verificarSesion, (req, res) => {
  if (req.usuario.rol !== 'administrador') return res.status(403).json({ error: 'Acceso reservado para administradores.' });
  res.json({ mensaje: 'Acceso concedido al panel de administración.', informe: 'Hay 3 tareas pendientes de revisión.' });
});

async function iniciar() {
  if (!emulador && (!process.env.GCLOUD_PROJECT || !process.env.FIREBASE_WEB_API_KEY)) {
    throw new Error('Configura GCLOUD_PROJECT y FIREBASE_WEB_API_KEY para usar Firebase real.');
  }
  if (emulador) await prepararUsuarios();
  app.listen(3000, '0.0.0.0', () => console.log('Aplicación disponible en el puerto 3000'));
}
iniciar().catch(error => { console.error(error); process.exit(1); });
