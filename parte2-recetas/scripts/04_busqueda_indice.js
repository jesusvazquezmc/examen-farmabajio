// Parte II - 3: búsqueda de recetas de un paciente ANTES y DESPUÉS del índice
db = db.getSiblingDB("farmabajio");
try { db.recetas.dropIndex("idx_paciente_fecha"); } catch (e) {}

const pid = db.recetas.findOne({ folio: /^R-0/ }).paciente.id;
const consulta = () => db.recetas.find({ "paciente.id": pid }).sort({ fecha: -1 });

function resumen(titulo, exp) {
  const wp = exp.queryPlanner.winningPlan;
  let plan = wp.queryPlan || wp, etapas = [];
  while (plan) { etapas.push(plan.stage + (plan.indexName ? "(" + plan.indexName + ")" : "")); plan = plan.inputStage; }
  const s = exp.executionStats;
  print("===== " + titulo + " =====");
  print("Paciente buscado:        " + pid);
  print("Plan de ejecución:       " + etapas.join(" <- "));
  print("Recetas encontradas:     " + s.nReturned);
  print("Documentos revisados:    " + s.totalDocsExamined);
  print("Entradas de índice:      " + s.totalKeysExamined);
  print("Tiempo (ms):             " + s.executionTimeMillis);
  print("");
}

resumen("ANTES del índice", consulta().explain("executionStats"));
db.recetas.createIndex({ "paciente.id": 1, fecha: -1 }, { name: "idx_paciente_fecha" });
resumen("DESPUÉS del índice", consulta().explain("executionStats"));
print("Índices de la colección recetas:");
printjson(db.recetas.getIndexes().map(i => i.name));
