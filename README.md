# Raquel Rodríguez · Viviendas sostenibles

Dos proyectos en un mismo repositorio:

| Carpeta | Qué es | Dominio |
|---|---|---|
| [`web/`](web) | Web pública para constructores, promotores y reformistas (Next.js) | `raquelrodriguez.es` |
| [`panel/`](panel) | Panel interno de Raquel: leads de la web, CRM, empresas, facturas, tareas y paquete para la gestoría (Next.js + Prisma) | `app.raquelrodriguez.es` |

## Cómo se conectan

El formulario de contacto de la web envía cada solicitud a `https://app.raquelrodriguez.es/api/leads`.
En el panel aparece en **Leads web** con una tarea para llamar al día siguiente.
La ruta `/api/leads` es la única pública del panel: solo acepta envíos desde `raquelrodriguez.es`,
filtra robots, limita los envíos por IP y guarda la prueba del consentimiento.

## Puesta en marcha

```bash
# Web
cd web && npm install && npm run dev

# Panel
cd panel && npm install && cp .env.example .env   # rellena los valores
npx prisma db push && npm run dev
```

Más detalles del panel (variables, despliegue con disco persistente) en [`panel/README.md`](panel/README.md).

## Lo que nunca se sube

Contraseñas, claves (`.env`), la base de datos del panel y las facturas subidas. Están en `.gitignore`.
