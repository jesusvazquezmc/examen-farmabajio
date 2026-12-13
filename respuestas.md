# Examen Ingeniería de Datos I – FarmaBajío
Respuestas (base para el reporte PDF)

---

## I. Selección de modelo NoSQL

### 1. Ventajas y desventajas de usar NoSQL en lugar de una base relacional

**Ventaja 1 – No todos los datos tienen que tener la misma forma.**
En una base relacional todos los productos tendrían las mismas columnas, aunque no las usen. En NoSQL cada producto guarda solo los datos que necesita.
*Ejemplo:* en FarmaBajío una vacuna necesita su temperatura de conservación, un labial su tono y un medicamento su sustancia activa. En una tabla habría muchas columnas vacías, y para agregar un producto nuevo con otros datos tendría que modificar la tabla completa. En MongoDB cada producto es un documento con sus propios campos y no hay que cambiar nada.

**Ventaja 2 – Puede crecer agregando más servidores.**
Cuando una base relacional se queda chica, normalmente hay que comprar un servidor más grande y más caro, y si ese servidor falla se cae todo. NoSQL está hecho para repartir los datos entre varios servidores normales (sharding) y tener copias en otros (réplicas).
*Ejemplo:* si las ventas de Aguascalientes, Zacatecas y Jalisco crecen mucho, en lugar de cambiar el servidor por uno más potente agrego otro y MongoDB reparte las ventas entre los dos, como pasó en la Parte IV. Y si un servidor se cae, otra copia sigue atendiendo, como en la Parte III.

**Desventaja 1 – Es más difícil asegurar que los datos siempre cuadren.**
Las bases relacionales tienen transacciones muy confiables: un grupo de operaciones se hace completo o no se hace nada. En NoSQL las transacciones existen, pero son más limitadas o más lentas, sobre todo cuando los datos están repartidos en varios servidores, porque estas bases priorizan la velocidad y la disponibilidad.
*Ejemplo:* si en FarmaBajío solo queda 1 caja de insulina y dos sucursales la venden al mismo tiempo, las dos podrían ver que hay 1 y restarla. Sin una transacción fuerte, el inventario quedaría en −1.

**Desventaja 2 – No hay JOINs ni llaves foráneas, y se repiten datos.**
En NoSQL no existe el JOIN como en SQL, así que para no unir colecciones muchas veces se copia la misma información en varios documentos. Además, la base no revisa que un dato apunte a algo que de verdad existe.
*Ejemplo:* si en cada venta de FarmaBajío guardo copiado el nombre del producto y luego el nombre cambia, tengo que actualizar miles de ventas en lugar de un solo registro. Y si borro a un médico, MongoDB me deja hacerlo aunque tenga recetas, y esas recetas se quedan apuntando a un médico que ya no existe. En una base relacional la llave foránea no lo permitiría.

### 2. ¿Qué modelo usaría para cada necesidad?

| Necesidad | Modelo | ¿Por qué? |
|---|---|---|
| a) El carrito de compras del sitio web | **Clave-valor** | Siempre busco el carrito por una sola cosa: el usuario o la sesión. Es como un diccionario: la clave es el usuario y el valor es su carrito. Es muy rápido y el carrito se puede borrar solo después de un tiempo si no compra. |
| b) La temperatura de los refrigeradores de vacunas, cada 10 segundos | **Columnas anchas** | Son muchísimas escrituras: cada refrigerador manda 8,640 lecturas al día. Este modelo está hecho para escribir mucho y rápido, y guarda los datos ordenados por refrigerador y por hora, así es fácil consultar un periodo de tiempo. |
| c) Las interacciones peligrosas entre medicamentos | **Grafos** | Lo importante aquí son las relaciones. Cada medicamento es un punto y cada interacción es una línea entre dos puntos. Revisar si una receta tiene una combinación peligrosa es solo seguir esas líneas. En SQL serían muchos JOINs. |
| d) El catálogo de productos, donde cada categoría tiene datos distintos | **Documentos** | Cada producto es un documento con sus propios campos. Un medicamento, un cosmético y una vacuna pueden tener datos diferentes sin columnas vacías y sin modificar nada para agregar productos nuevos. |
| e) La facturación y la contabilidad de la empresa | **Relacional** | Aquí no se puede equivocar ni un peso. Necesito transacciones seguras, datos siempre bien relacionados (factura, cliente, pago) y reportes con SQL. Además las facturas (CFDI) tienen una estructura fija, así que no necesito flexibilidad. |

---

## II. Recetas en MongoDB

### 1. Diseño del documento de una receta

**Qué guardé dentro de la receta:**
- **Los medicamentos con su dosis, frecuencia y días.** Solo existen para esa receta, son pocos y siempre que veo una receta quiero ver sus medicamentos. Al guardarlos dentro, con una sola consulta tengo la receta completa.
- **Folio, fecha y sucursal.** Son datos de la receta misma. De la sucursal solo guardo su clave (AGS, ZAC o JAL), porque son solo 3 y casi nunca cambian.

**Qué puse en otra colección:**
- **Pacientes y médicos.** Cada uno tiene muchos datos propios (teléfono, alergias, cédula, especialidad) y aparece en muchas recetas. Si los copiara completos en cada receta y un paciente cambiara de teléfono, tendría que cambiarlo en todas sus recetas.

**Decisión intermedia:** en la receta guardo el `id` del paciente y del médico, para buscar sus datos completos si los necesito, **y también una copia de su nombre**, para mostrar la receta sin consultar otra colección (en MongoDB no hay JOIN). Copio solo el nombre porque casi nunca cambia. A esto se le llama *patrón de referencia extendida*.

**Ejemplo de una receta (real, generada por mi script, captura `p2_3_carga.png`):**
```json
{
  "folio": "R-000001",
  "fecha": "2026-01-05T23:01:47Z",
  "paciente": { "id": "PAC-00323", "nombre": "Pedro Hernández Díaz" },
  "medico":   { "id": "MED-004",   "nombre": "Dr(a). Ana Pérez" },
  "sucursal": "JAL",
  "medicamentos": [
    { "nombre": "Salbutamol inhalador", "dosis": "2 disparos", "frecuencia": "cada 6 h", "dias": 3 },
    { "nombre": "Paracetamol 500 mg",   "dosis": "1 tableta",  "frecuencia": "cada 8 h", "dias": 4 }
  ]
}
```

### 2. Que MongoDB no acepte recetas incompletas

MongoDB por defecto acepta cualquier documento, aunque le falten datos. Para una receta médica eso no puede pasar, así que creé la colección `recetas` (captura `p2_1_coleccion.png`) con un **validador `$jsonSchema`**, que funciona como un filtro en la entrada: revisa cada receta antes de guardarla y, si no cumple las reglas, la rechaza.

**Reglas que puse:**
- Campos obligatorios: folio, fecha, paciente, médico, sucursal y medicamentos.
- La lista de medicamentos debe tener **al menos 1** (`minItems: 1`).
- Cada medicamento debe traer nombre y dosis.
- La sucursal solo puede ser AGS, ZAC o JAL.
- Si algo no se cumple, MongoDB **rechaza** el documento (`validationAction: "error"`).

**Prueba** (capturas `p2_2_validacion_a.png` y `p2_2_validacion_b.png`):

| Intento | Resultado | Motivo que dio MongoDB |
|---|---|---|
| Receta completa | ✅ Se guardó | — |
| Sin paciente | ❌ Rechazada | `missingProperties: ['paciente']` |
| Lista de medicamentos vacía | ❌ Rechazada | `minItems: 1`, `numberOfItems: 0` |
| Sin el campo medicamentos | ❌ Rechazada | `missingProperties: ['medicamentos']` |

Al final solo quedó **1 receta guardada**, la completa. Probé la lista vacía aparte porque ahí el campo sí existe, pero no trae ningún medicamento; sin la regla `minItems` esa receta se habría colado.

### 3. 10,000 recetas y un índice

Con un script generé **10,000 recetas** al azar (2,000 pacientes, 30 médicos, 3 sucursales y 12 medicamentos). Las inserté en lotes de 1,000 con `insertMany`, que es mucho más rápido que una por una: tardó 825 ms. Junto con la receta de prueba quedaron 10,001 (captura `p2_3_carga.png`).

Después busqué las recetas del paciente **PAC-00323**, ordenadas de la más nueva a la más vieja, y usé `explain()` para ver cómo hizo la búsqueda MongoDB antes y después de crear el índice (captura `p2_4_indice.png`):

| | Sin índice | Con índice |
|---|---|---|
| Cómo buscó | SORT ← COLLSCAN | FETCH ← IXSCAN |
| Recetas encontradas | 4 | 4 |
| Documentos revisados | **10,001** | **4** |
| Tiempo | 15 ms | 1 ms |

**¿Qué cambió?** Sin índice, MongoDB hizo un COLLSCAN: revisó las 10,001 recetas una por una para encontrar 4, y luego tuvo que ordenarlas (SORT). Es como buscar a alguien en una pila de hojas desordenadas. Con el índice hizo un IXSCAN: como el índice de un libro, ya tiene las recetas acomodadas por paciente, así que fue directo a las 4 que buscaba.

**¿Por qué ese índice?** Lo hice con dos campos, `{paciente.id: 1, fecha: -1}`, porque la búsqueda filtra por paciente **y** ordena por fecha. Así, dentro de cada paciente las recetas ya están ordenadas y desapareció el paso de SORT.

Lo más importante no es el tiempo sino los documentos revisados: pasó de 10,001 a 4. Con un millón de recetas, sin índice revisaría un millón y con índice seguirían siendo unas cuantas. El costo es que el índice ocupa espacio y hace un poco más lento guardar recetas, pero en una farmacia se consulta mucho más de lo que se escribe, así que vale la pena.

---

## III. Replicación en MongoDB

### 1. Montar el replica set
Levanté con Docker 3 servidores de MongoDB (`mongo1`, `mongo2` y `mongo3`) con la opción `--replSet rsFarma` y los uní en un replica set con `rs.initiate()`. En un replica set todos tienen los mismos datos, pero solo uno recibe escrituras: el **primario**. Los demás son **secundarios**, copias que se actualizan solas y que pueden tomar su lugar si falla.

Usé 3 servidores porque para elegir un nuevo primario se necesita la mayoría de votos. Con 3, si se cae uno, los otros 2 siguen siendo mayoría.

Resultado (captura `p3_1_replicaset.png`):
- **mongo1 → PRIMARY**
- **mongo2 y mongo3 → SECONDARY**

### 2. Guardar en el primario y revisar en los secundarios
Guardé 5 recetas de prueba (RS-0001 a RS-0005) conectándome al replica set completo. Yo no elegí el servidor: MongoDB mandó la escritura automáticamente al primario, `mongo1`, porque es el único que acepta escrituras (captura `p3_2_insertar.png`). Las guardé con `writeConcern: majority`, es decir, MongoDB no confirmó hasta que la mayoría de los servidores ya las tenía.

Después me conecté **directamente** a `mongo2` y a `mongo3`, que no son primarios (`¿es primario?: false`), y en los dos aparecen las **5 recetas** (capturas `p3_2_secundarios_a.png` y `p3_2_secundarios_b.png`).

Esto funciona porque el primario anota cada cambio en una bitácora llamada **oplog**, y los secundarios la leen todo el tiempo y repiten las mismas operaciones. Así, sin hacer nada extra, los 3 servidores tienen los mismos datos.

### 3. Apagar el primario
Apagué `mongo1`, el primario, con `docker kill`, que lo corta de golpe, para simular que el servidor falló de verdad (captura `p3_3_caida.png`).

**¿Quién tomó su lugar?** **mongo3** se volvió el nuevo PRIMARY, mongo2 siguió como SECONDARY y mongo1 apareció como *not reachable/healthy*.

**¿Cuánto tardó?** Unos **9.8 segundos** desde que lo apagué hasta que se confirmó el nuevo primario (esa medición incluye también lo que tarda en abrir la consulta).

**¿Por qué tarda eso?** Los servidores se mandan un "¿sigues vivo?" (heartbeat) cada 2 segundos. Si pasan unos 10 segundos sin respuesta del primario, los secundarios lo dan por caído y hacen una votación. mongo3 ganó porque consiguió la mayoría: 2 de 3 votos (el suyo y el de mongo2).

**Al volver a encender mongo1** (captura `p3_3_regreso.png`) **regresó como SECONDARY**, no como primario, porque:
- Ya había un primario funcionando bien (mongo3), y MongoDB no cambia de primario si no hace falta.
- Todos tienen la misma prioridad, así que mongo1 no tiene motivo para reclamar el puesto.
- mongo1 venía atrasado: primero tuvo que ponerse al día copiando del oplog lo que pasó mientras estuvo apagado.

Si quisiera que mongo1 siempre regresara como primario, tendría que darle mayor prioridad (`priority`).

### 4. ¿Y si se apagan 2 de los 3 servidores?
**No se podría seguir guardando información.**
Para que haya un primario se necesita que **la mayoría** de los servidores esté de acuerdo; con 3 servidores, la mayoría es 2. Si se apagan 2, el que queda no tiene mayoría y no puede ser primario. Si lo era, deja de serlo y se vuelve secundario. Así que **no acepta escrituras**; solo se podría leer, conectándose a él con `readPreference: secondary`.

MongoDB lo hace a propósito para evitar el *split brain* (cerebro dividido). Si se cortara la red y cada lado pudiera nombrar su propio primario, habría dos primarios guardando datos distintos al mismo tiempo, y después no se sabría cuál es el correcto. Con la regla de mayoría solo un lado puede tener primario.

Los datos no se pierden: en cuanto regresa uno de los servidores apagados vuelve a haber mayoría, se elige un primario y se puede volver a guardar.

---

## IV. Sharding en MongoDB

### 1. Montar el clúster
Monté con Docker un clúster pequeño con 4 contenedores: un **config server** (`cfg1`), dos **shards** (`shard1` y `shard2`) y un **mongos**. Primero inicié el config server y los shards, y después, desde mongos, registré los dos shards con `sh.addShard()`. Con `listShards` se ve que el clúster reconoce a `rsShard1` y `rsShard2` como activos (capturas `p4_1_cluster.png` y `p4_4_estado.png`).

**¿Para qué sirve cada parte?** Lo pienso como una bodega:
- **Shards = los estantes.** Ahí se guardan los datos de verdad. Cada shard tiene solo una parte de las ventas, no una copia completa.
- **Config server = el mapa de la bodega.** No guarda ventas. Guarda qué pedazo de los datos está en qué shard y cuál es la shard key.
- **mongos = el encargado del mostrador.** La aplicación solo habla con él, como si fuera un MongoDB normal. Él revisa el mapa, va al shard correcto y, si tuvo que ir a varios, junta los resultados antes de entregarlos. (El mensaje `isdbgrid` confirma que es un mongos.)

MongoDB pide que cada shard sea un replica set. Aquí cada uno tiene un solo servidor para mantener el clúster pequeño, pero en producción cada shard tendría 3 servidores como en la Parte III, para no perder datos si uno falla.

### 2. Repartir las ventas usando el folio con hash
Creé la colección `ventas` repartida entre los dos shards con la shard key `{folio: "hashed"}` (`sh.shardCollection`). Después cargué **50,000 ventas** de prueba, cada una con folio, sucursal, fecha, cliente y total (captura `p4_2_ventas.png`). Al contar conectándome directo a cada shard quedó así:

| Shard | Ventas | % |
|---|---|---|
| rsShard1 | 25,349 | 50.7 % |
| rsShard2 | 24,651 | 49.3 % |

`getShardDistribution()` lo confirma: 50.69 % / 49.3 % de los datos y 2 pedazos (chunks) en cada shard (captura `p4_4_estado.png`).

**¿Por qué tan parejo?** MongoDB le aplica una fórmula (hash) al folio que convierte folios seguidos, como V-000001 y V-000002, en números muy distintos. Es como barajar cartas: aunque las ventas entran en orden, quedan revueltas y caen al azar en un shard o en el otro. No sale exactamente 50/50 porque es al azar, pero con 50,000 ventas la diferencia es mínima.

### 3. Buscar por folio vs. buscar por sucursal
Busqué una venta por su folio (`V-012345`) y después todas las ventas de la sucursal AGS, y revisé con `explain()` a cuántos shards fue MongoDB (captura `p4_3_consultas.png`):

| | Una venta por folio | Todas las ventas de AGS |
|---|---|---|
| Tipo de plan | SINGLE_SHARD | SHARD_MERGE |
| Shards a los que fue | **1** (rsShard1) | **2** (los dos) |
| Documentos revisados | 1 | 50,000 |
| Resultados | 1 | 16,530 |
| Tiempo | 9 ms | 57 ms |

**¿A qué se debe la diferencia?** A si la búsqueda usa o no la shard key.
- El **folio es la shard key**. mongos le aplica la misma fórmula hash, ve en el mapa del config server en qué shard está esa venta y va **solo a ese**. Es una consulta dirigida.
- La **sucursal no es la shard key**. Las ventas de AGS quedaron repartidas al azar en los dos shards, así que mongos no sabe dónde están: tiene que **preguntarle a todos** y luego juntar las respuestas (por eso dice SHARD_MERGE). Además, como no hay índice por sucursal, cada shard revisó todas sus ventas.

Con 2 shards no se nota tanto, pero con 20 shards la búsqueda por folio seguiría yendo a 1 y la de sucursal tendría que ir a los 20. Por eso la shard key se debe elegir pensando en las búsquedas más comunes.

---

## V. Elección de la shard key
La búsqueda más común es: **"las ventas de una sucursal en un rango de fechas"**.

### 1. Tabla
Una buena shard key debe tener muchos valores distintos, repartir las ventas nuevas entre varios shards y coincidir con la búsqueda más común.

| Campo | ¿Buena shard key? | ¿Por qué? |
|---|---|---|
| sucursal | **No** | Solo hay 3 sucursales, así que los datos solo se pueden partir en 3 grupos; si agrego un cuarto shard, no tendría nada que guardar. Además, si una sucursal vende mucho más que las otras, su shard se satura. |
| fecha | **No** | La fecha siempre avanza, así que todas las ventas de hoy caen en el último pedazo, en un solo shard. Ese shard hace todo el trabajo y los demás casi nada. Además, la búsqueda también pide la sucursal y la fecha sola no la ubica. |
| cliente | **No** (para esta búsqueda) | Hay muchos clientes y repartiría bien las ventas, pero la búsqueda no usa al cliente. mongos tendría que preguntarle a todos los shards cada vez, como pasó con la búsqueda por sucursal en la Parte IV. |
| sucursal y fecha juntos | **Sí** | Usaría `{sucursal: 1, fecha: 1}`. Es exactamente lo que pide la búsqueda: con la sucursal y el rango de fechas, mongos va directo al shard o shards que tienen ese pedazo. Juntos dan muchísimas combinaciones, así que se pueden partir en muchos pedazos, y las ventas nuevas se reparten al menos en 3 lugares (uno por sucursal) en vez de en uno solo. |

### 2. ¿Qué problema tendría usar el folio, que siempre aumenta, como shard key por rangos en lugar de hash?
Con rangos, MongoDB acomoda los folios en orden: los más chicos en un shard y los más grandes en otro. Como el folio siempre aumenta, cada venta nueva tiene un folio más grande que todas las anteriores, así que **todas las ventas nuevas caerían siempre en el último rango, que está en un solo shard.**

Ese shard recibiría el 100 % de las escrituras y se saturaría (*hot shard*), mientras los demás casi no trabajan. Es como tener dos cajas en la farmacia, pero que todos los clientes se formen en la misma. Además, MongoDB tendría que estar moviendo datos todo el tiempo para emparejar los shards, y eso también gasta recursos. Agregar más shards no ayudaría, porque lo nuevo seguiría cayendo en el último.

Con **hash**, folios seguidos quedan revueltos y las ventas se reparten entre todos los shards, como se vio en la Parte IV (50.7 % / 49.3 %). Los rangos solo convendrían para buscar rangos de folios, pero esa búsqueda casi no se usa.
