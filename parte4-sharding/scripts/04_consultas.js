// Parte IV - 3: búsqueda por folio vs. búsqueda por sucursal (en sh-mongos)
db = db.getSiblingDB("farmabajio");

function analizar(titulo, filtro) {
  const exp = db.ventas.find(filtro).explain("executionStats");
  const wp = exp.queryPlanner.winningPlan;
  const shards = (exp.executionStats.executionStages.shards || []);
  print("===== " + titulo + " =====");
  print("Filtro:                 " + JSON.stringify(filtro));
  print("Tipo de plan en mongos: " + wp.stage);
  print("Shards consultados:     " + shards.length + "  -> " + shards.map(s => s.shardName).join(", "));
  shards.forEach(s => print("   " + s.shardName.padEnd(9) + " docs revisados: " + String(s.totalDocsExamined).padEnd(7) + " devueltos: " + s.nReturned));
  print("Resultados totales:     " + exp.executionStats.nReturned);
  print("Tiempo (ms):            " + exp.executionStats.executionTimeMillis);
  print("");
}

analizar("Búsqueda de UNA venta por folio", { folio: "V-012345" });
analizar("Búsqueda de TODAS las ventas de una sucursal", { sucursal: "AGS" });
printjson(db.ventas.findOne({ folio: "V-012345" }));
