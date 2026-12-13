# Examen Ingeniería de Datos I – FarmaBajío (MongoDB con Docker)

**Alumno:** Juan Jesús Vázquez Martín del Campo · **Grupo:** 7° C · **Profesor:** Gerardo Salazar Salazar
Universidad Autónoma de Aguascalientes – Centro de Ciencias Básicas

Base de datos `farmabajio` creada desde cero con datos de prueba generados por scripts. Todo corre con **Docker** (imagen `mongo:7`) y los scripts se ejecutan con `mongosh` dentro de los contenedores.

## Requisitos
- Docker Desktop (con Docker Compose v2)
- Git
- No hace falta instalar MongoDB localmente

Los comandos están escritos para **PowerShell (Windows)** y se corren **desde la raíz del repositorio**. Los scripts de cada parte se montan dentro de los contenedores en `/scripts`, por eso se ejecutan con `docker exec ... mongosh /scripts/archivo.js`. Conviene apagar una parte (`docker compose down`) antes de levantar la siguiente.

Las Partes I y V del examen son teóricas: sus respuestas están en `respuestas.md`.

## Estructura
```
parte2-recetas/      Parte II: recetas con validación, 10,000 recetas e índice
parte3-replicaset/   Parte III: replica set de 3 nodos y prueba de caída del primario
parte4-sharding/     Parte IV: clúster con config server, 2 shards y mongos
capturas/            Capturas de pantalla de cada ejecución
respuestas.md        Respuestas del examen (Partes I a V)
```

| Parte | Contenedores | Puerto en el host |
|---|---|---|
| II | `farmabajio-mongo` | 27020 |
| III | `rs-mongo1`, `rs-mongo2`, `rs-mongo3` | 27031, 27032, 27033 |
| IV | `sh-cfg1`, `sh-shard1`, `sh-shard2`, `sh-mongos` | 27040 (solo mongos) |

Los puertos no chocan con un MongoDB local en el 27017.

## Parte II – Recetas (1 servidor)
```powershell
cd parte2-recetas
docker compose up -d
docker exec farmabajio-mongo mongosh --quiet /scripts/01_crear_coleccion.js   # catálogos + colección con $jsonSchema
docker exec farmabajio-mongo mongosh --quiet /scripts/02_prueba_validacion.js # intenta guardar recetas incompletas
docker exec farmabajio-mongo mongosh --quiet /scripts/03_carga_recetas.js     # genera 10,000 recetas
docker exec farmabajio-mongo mongosh --quiet /scripts/04_busqueda_indice.js   # explain antes/después del índice
docker compose down
```

## Parte III – Replica set `rsFarma` (3 servidores)
```powershell
cd parte3-replicaset
docker compose up -d
docker exec rs-mongo1 mongosh --quiet /scripts/01_iniciar_rs.js       # crea rsFarma y muestra PRIMARY/SECONDARY
docker exec rs-mongo1 mongosh "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/?replicaSet=rsFarma" --quiet /scripts/03_insertar_primario.js
docker exec rs-mongo1 mongosh --quiet /scripts/04_leer_secundarios.js

# Ver los roles en cualquier momento
docker exec rs-mongo2 mongosh --quiet /scripts/02_estado.js

# Caída del primario y medición del tiempo (si el primario no es mongo1, cambiar rs-mongo1 y CAIDO por el que sea)
$t0 = Get-Date; docker kill rs-mongo1; docker exec -e CAIDO=mongo1:27017 rs-mongo2 mongosh --quiet /scripts/05_esperar_primario.js; "Tiempo total: {0:N1} s" -f ((Get-Date)-$t0).TotalSeconds

# Regreso del servidor caído
docker start rs-mongo1
Start-Sleep -Seconds 15
docker exec rs-mongo2 mongosh --quiet /scripts/02_estado.js
docker compose down
```

## Parte IV – Sharding
| Contenedor | Papel |
|---|---|
| `sh-cfg1` | Config server (replica set `rsConfig`) |
| `sh-shard1` | Shard 1 (replica set `rsShard1`) |
| `sh-shard2` | Shard 2 (replica set `rsShard2`) |
| `sh-mongos` | Router (puerto 27040 en el host) |

```powershell
cd parte4-sharding
docker compose up -d
docker exec sh-cfg1 mongosh --quiet /scripts/01_iniciar_servidores.js  # inicia config server y shards
Start-Sleep -Seconds 10
docker exec sh-mongos mongosh --quiet /scripts/02_agregar_shards.js    # registra los shards
docker exec sh-mongos mongosh --quiet /scripts/03_cargar_ventas.js     # ventas con shard key {folio: "hashed"} + 50,000 ventas (tarda 2-3 min)
docker exec sh-mongos mongosh --quiet /scripts/04_consultas.js         # búsqueda por folio vs. por sucursal
docker exec sh-mongos mongosh --quiet /scripts/05_estado_cluster.js    # resumen del clúster y distribución
docker compose down
```

Si `02_agregar_shards.js` marca un error de conexión, esperar unos segundos más y volver a correrlo.

## Resultados principales
- **Validación:** las recetas sin paciente o sin medicamentos se rechazan con `Document failed validation`.
- **Índice:** buscar las recetas de un paciente pasó de revisar 10,001 documentos (COLLSCAN, 15 ms) a 4 (IXSCAN, 1 ms).
- **Replica set:** al caer el primario se eligió uno nuevo en unos 10 s; el servidor caído regresó como secundario.
- **Sharding:** 50.7 % / 49.3 % de las ventas en cada shard; la búsqueda por folio fue a 1 shard y la búsqueda por sucursal a los 2.
