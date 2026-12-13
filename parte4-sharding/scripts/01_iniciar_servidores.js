// Parte IV - 1a: iniciar el config server y los dos shards (cada uno es un replica set de 1 nodo)
// Se ejecuta en el contenedor sh-cfg1
function iniciar(host, config) {
  const admin = new Mongo("mongodb://" + host + "/?directConnection=true").getDB("admin");
  const r = admin.runCommand({ replSetInitiate: config });
  print(host.padEnd(14) + " -> " + (r.ok ? "iniciado como " + config._id : r.errmsg));
  let i = 0;
  while (!admin.hello().isWritablePrimary && i < 60) { sleep(1000); i++; }
  print(host.padEnd(14) + " -> listo (PRIMARY de " + config._id + ")");
}
iniciar("cfg1:27017",   { _id: "rsConfig", configsvr: true, members: [{ _id: 0, host: "cfg1:27017" }] });
iniciar("shard1:27017", { _id: "rsShard1", members: [{ _id: 0, host: "shard1:27017" }] });
iniciar("shard2:27017", { _id: "rsShard2", members: [{ _id: 0, host: "shard2:27017" }] });
