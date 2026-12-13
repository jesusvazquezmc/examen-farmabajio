// Parte IV - 1b: registrar los dos shards en el clúster (se ejecuta en sh-mongos)
[ "rsShard1/shard1:27017", "rsShard2/shard2:27017" ].forEach(s => {
  const r = sh.addShard(s);
  print("addShard " + s + " -> " + (r.ok ? "OK (" + r.shardAdded + ")" : r.errmsg));
});
print("\n===== Shards que reconoce el clúster =====");
db.adminCommand({ listShards: 1 }).shards.forEach(s => print("  " + s._id.padEnd(10) + " " + s.host + "   estado: " + s.state));
print("\n===== Componentes =====");
print("  mongos (router):        mongos:27017  (hello.msg = " + db.hello().msg + ", es decir, es un router)");
print("  config server:          " + db.adminCommand({ getShardMap: 1 }).map.config);
