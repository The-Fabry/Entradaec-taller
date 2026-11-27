# Entradaec-taller · EntradaEC

Proyecto práctico del curso **Fundamentos de GitHub, SDLC e IA agéntica** (Preparación GH-600 / Universidad Técnica de Ambato · CTT–FISEI · Ing. Javier Vargas).

EntradaEC es un sistema didáctico local de venta simulada de entradas para eventos en Ecuador con soporte para concurrencia atómica, idempotencia de transacciones y control estricto de aforo.

---

## 🎯 Objetivo y Criterios del Proyecto

1. **Gestión Concurrente de Aforo**:
   - Garantizar que si múltiples usuarios intentan comprar la última entrada simultáneamente, exactamente **una venta** sea confirmada (`201 Created`) y las demás sean rechazadas (`409 Conflict`), asegurando cupo final 0 y sin sobreventas (*overselling*).
2. **Idempotencia y Reintentos**:
   - Ante fallos de red o reenvíos accidentales del cliente, una solicitud con una misma clave única de transacción recupera el comprobante original sin decrementar el aforo nuevamente ni crear duplicados.
3. **Persistencia Transaccional Nativa**:
   - Implementado con `node:sqlite` (`DatabaseSync`) en modo WAL / `BEGIN IMMEDIATE`, sin necesidad de ORMs pesados.
4. **SDLC, Gobernanza y Buenas Prácticas**:
   - Control de código mediante `CODEOWNERS`.
   - Reglas de automatización CI/CD con GitHub Actions (`.github/workflows/entrega.yml`).
   - Instrucciones para agentes de IA en `.github/copilot-instructions.md` y perfil especializado `.github/agents/revisor-aforo.agent.md`.

---

## 📂 Estructura del Repositorio

```text
Entradaec-taller/
├── .github/
│   ├── agents/
│   │   └── revisor-aforo.agent.md    # Perfil del agente revisor de aforo y reintentos
│   ├── workflows/
│   │   └── entrega.yml              # Pipeline de CI (pruebas) y CD (empaquetado)
│   ├── CODEOWNERS                   # Propietarios de código obligatorios para PRs
│   └── copilot-instructions.md      # Instrucciones de contexto para GitHub Copilot / LLMs
├── material_taller/
│   ├── entradaec.bundle             # Historial Git de referencia del autor
│   ├── EntradaEC_Proyecto.zip       # Archivo original del proyecto
│   ├── Fundamentos de GitHub, SDLC e IA.pdf # Diapositivas completas del curso
│   └── Guia de comandos para Windows PowerShell.txt # Guía paso a paso de comandos
├── public/
│   ├── index.html                   # Interfaz de la cartelera de eventos
│   └── app.js                       # Lógica del cliente, llamadas REST y sessionStorage
├── .gitignore                       # Ignora entradas.db, logs y node_modules
├── package.json                     # Scripts y configuración de runtime Node.js
├── README.md                        # Documentación principal del taller
├── server.js                        # Servidor HTTP nativo y endpoints REST
├── tienda.js                        # Lógica de base de datos SQLite y transacciones
└── tienda.test.js                   # Suite de pruebas unitarias y de concurrencia
```

---

## 🚀 Requisitos y Ejecución Local

### Prerrequisitos
- **Node.js** >= 22 (recomendado Node 22 o Node 24).
- **Git** y **PowerShell** (Windows).

### Ejecutar las pruebas
Ejecuta la suite de pruebas nativa de Node.js:
```powershell
npm test
```
Esto valida:
- Idempotencia en compras repetidas.
- Concurrencia entre compradores compitiendo por la última entrada (mediante `Worker` threads y `Atomics`).
- Rechazo por colisión de clave en eventos distintos.
- Rechazo por evento inexistente o agotado.
- Correcta inicialización de catálogo y base SQLite.

### Iniciar la tienda
```powershell
npm start
```
Abre en tu navegador: [http://localhost:3000](http://localhost:3000).

---

## ⚙️ Flujo SDLC y GitHub

1. **Ramas y Convenciones**:
   - `main`: Rama de producción protegida por branch rulesets y CI.
   - `feat/catalogo`: Desarrollo de cartelera y endpoints de consulta.
   - `feat/revision-aforo`: Incorporación de pruebas, agente y validaciones de aforo.
2. **GitHub Actions (`entrega.yml`)**:
   - En cada `push` o `pull_request`: Ejecuta `npm test` en Node 24 sobre Ubuntu.
   - En `push` hacia `main`: Genera el artefacto descargable `entradaec` con la versión verificada.
3. **Agente Revisor de Aforo**:
   - Inspecciona `comprar()` y `tienda.test.js` para asegurar que las transacciones `BEGIN IMMEDIATE` y `ROLLBACK` previenen condiciones de carrera.

---

**Autor del repositorio**: [The-Fabry](https://github.com/The-Fabry)  
**Curso**: Fundamentos de GitHub, SDLC e IA agéntica  
**Fecha**: Noviembre 2026
