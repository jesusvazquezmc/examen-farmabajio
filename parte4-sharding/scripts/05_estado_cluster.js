// Parte IV: resumen del clúster y distribución de la colección ventas (en sh-mongos)
db = db.getSiblingDB("farmabajio");
print("===== Componentes del clúster =====");
print("  mongos (router):  mongos:27017  (hello.msg = " + db.hello().msg + ")");
print("  config server:    " + db.adminCommand({ getShardMap: 1 }).map.config);
db.adminCommand({ listShards: 1 }).shards.forEach(s => print("  shard:            " + s._id.padEnd(9) + " " + s.host));
print("\n===== Distribución de farmabajio.ventas =====");
printjson(db.ventas.getShardDistribution());
