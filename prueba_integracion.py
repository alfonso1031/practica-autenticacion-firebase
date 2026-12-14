"""Prueba los servicios ya iniciados con Docker Compose."""
import json
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def consultar(url, metodo='GET', datos=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    contenido = json.dumps(datos).encode() if datos is not None else None
    try:
        with urlopen(Request(url, data=contenido, headers=headers, method=metodo), timeout=10) as respuesta:
            return respuesta.status, json.load(respuesta)
    except HTTPError as error:
        return error.code, json.load(error)


def leer_clave_local(nombre):
    for linea in Path('.env').read_text(encoding='utf-8-sig').splitlines():
        clave, separador, valor = linea.partition('=')
        if separador and clave.strip() == nombre:
            return valor.strip()
    raise RuntimeError(f'No se encontró {nombre} en .env. Ejecuta configurar-demo.ps1.')


def iniciar_sesion(correo, clave):
    estado, datos = consultar(
        'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=clave-de-prueba',
        'POST', {'email': correo, 'password': clave, 'returnSecureToken': True})
    return estado, datos


class AutenticacionTest(unittest.TestCase):
    def test_sin_sesion_no_accede(self):
        estado, _ = consultar('http://127.0.0.1:3001/api/administracion')
        self.assertEqual(estado, 401)

    def test_estudiante_no_es_administrador(self):
        estado, sesion = iniciar_sesion('estudiante@ejemplo.com', leer_clave_local('PRACTICA_CLAVE_ESTUDIANTE'))
        self.assertEqual(estado, 200)
        token = sesion['idToken']
        estado, perfil = consultar('http://127.0.0.1:3001/api/perfil', token=token)
        self.assertEqual((estado, perfil['rol']), (200, 'estudiante'))
        estado, _ = consultar('http://127.0.0.1:3001/api/administracion', token=token)
        self.assertEqual(estado, 403)

    def test_administrador_puede_consultar(self):
        estado, sesion = iniciar_sesion('admin@ejemplo.com', leer_clave_local('PRACTICA_CLAVE_ADMINISTRADOR'))
        self.assertEqual(estado, 200)
        estado, datos = consultar('http://127.0.0.1:3001/api/administracion', token=sesion['idToken'])
        self.assertEqual(estado, 200)
        self.assertIn('Acceso concedido', datos['mensaje'])

    def test_clave_incorrecta(self):
        estado, _ = iniciar_sesion('admin@ejemplo.com', 'clave-incorrecta')
        self.assertEqual(estado, 400)


if __name__ == '__main__':
    unittest.main()
