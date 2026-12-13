// Parte IV - 2: colección ventas repartida por folio con hash y carga de 50,000 ventas (en sh-mongos)
db = db.getSiblingDB("farmabajio");
db.ventas.drop();
sh.enableSharding("farmabajio");
printjson(sh.shardCollection("farmabajio.ventas", { folio: "hashed" }));

const sucursales = ["AGS", "ZAC", "JAL"];
const TOTAL = 50000, LOTE = 5000;
let lote = [];
const inicio = Date.now();
for (let i = 1; i <= TOTAL; i++) {
  lote.push({
    folio: "V-" + String(i).padStart(6, "0"),
    sucursal: sucursales[Math.floor(Math.random() * 3)],
    fecha: new Date(Date.UTC(2026, 0, 1) + Math.floor(Math.random() * 345 * 86400000)),
    cliente: "CLI-" + String(1 + Math.floor(Math.random() * 5000)).padStart(5, "0"),
    total: Math.round((20 + Math.random() * 1980) * 100) / 100
  });
  if (lote.length === LOTE) { db.ventas.insertMany(lote); lote = []; print("Insertadas: " + i); }
}
print("Total de ventas (vía mongos): " + db.ventas.countDocuments() + "  (" + (Date.now() - inicio) + " ms)");

print("\n===== Ventas guardadas en cada shard (conexión directa) =====");
[["rsShard1", "shard1:27017"], ["rsShard2", "shard2:27017"]].forEach(([nombre, host]) => {
  const n = new Mongo("mongodb://" + host + "/?directConnection=true").getDB("farmabajio").ventas.countDocuments();
  print("  " + nombre + ": " + n + " ventas (" + (n * 100 / TOTAL).toFixed(1) + "%)");
});
print("\n===== getShardDistribution() =====");
printjson(db.ventas.getShardDistribution());
