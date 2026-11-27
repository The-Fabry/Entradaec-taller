import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir, comprar } from './tienda.js';
import { Worker } from 'node:worker_threads';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('Una compra repetida conserva el comprobante y el cupo', () => {
  const db = abrir(':memory:');
  const primera = comprar(db, 1, 'pedido1');
  assert.equal(primera.status, 201);
  assert.deepEqual(comprar(db, 1, 'pedido1'), { status: 200, id: primera.id });
  assert.equal(comprar(db, 2, 'pedido1').status, 409);
  assert.equal(db.prepare('SELECT count(*) AS n FROM venta').get().n, 1);
  db.close();
});

test('Dos conexiones compiten por la última entrada', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'entradaec-'));
  const ruta = join(dir, 'test.db');
  const db = abrir(ruta);
  const puerta = new SharedArrayBuffer(4);
  const senal = new Int32Array(puerta);
  try {
    const tareas = ['compradorA', 'compradorB'].map(clave => new Promise((resolve, reject) => {
      const codigo = `import {parentPort,workerData as d} from 'node:worker_threads';
        import {abrir,comprar} from '${new URL('./tienda.js', import.meta.url)}';
        const db=abrir(d.ruta),s=new Int32Array(d.puerta);
        Atomics.add(s,0,1);Atomics.notify(s,0);
        Atomics.wait(s,0,1,5000);
        const r=comprar(db,1,d.clave);db.close();parentPort.postMessage(r.status);`;
      new Worker(new URL('data:text/javascript,' + encodeURIComponent(codigo)), { workerData: { ruta, clave, puerta } }).once('message', resolve).once('error', reject);
    }));
    assert.deepEqual((await Promise.all(tareas)).sort(), [201, 409]);
    assert.equal(Atomics.load(senal, 0), 2);
    assert.equal(db.prepare('SELECT cupo FROM evento WHERE id=1').get().cupo, 0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM venta').get().n, 1);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Rechazo cuando una clave existente intenta asociarse a otro evento', () => {
  const db = abrir(':memory:');
  const compra1 = comprar(db, 1, 'clave-unica-123');
  assert.equal(compra1.status, 201);

  const intentoConflicto = comprar(db, 2, 'clave-unica-123');
  assert.equal(intentoConflicto.status, 409);
  assert.equal(intentoConflicto.mensaje, 'La clave corresponde a otro evento.');
  db.close();
});

test('Rechazo cuando el evento no existe o se encuentra agotado', () => {
  const db = abrir(':memory:');
  const intentoInexistente = comprar(db, 999, 'clave-inexistente');
  assert.equal(intentoInexistente.status, 409);
  assert.equal(intentoInexistente.mensaje, 'Entradas agotadas o evento no disponible.');
  db.close();
});

test('Inicialización correcta del catálogo de eventos predeterminados', () => {
  const db = abrir(':memory:');
  const eventos = db.prepare('SELECT id, nombre, ciudad, precio, cupo FROM evento ORDER BY id').all();
  assert.equal(eventos.length, 3);
  assert.deepEqual({ ...eventos[0] }, { id: 1, nombre: 'Festival Andino', ciudad: 'Ambato', precio: 25, cupo: 1 });
  assert.deepEqual({ ...eventos[1] }, { id: 2, nombre: 'Jazz al anochecer', ciudad: 'Quito', precio: 18, cupo: 24 });
  assert.deepEqual({ ...eventos[2] }, { id: 3, nombre: 'Teatro en el parque', ciudad: 'Cuenca', precio: 12, cupo: 16 });
  db.close();
});
