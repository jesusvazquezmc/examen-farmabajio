// Parte III - 2: comprobar que las recetas están en los SECUNDARIOS
const secundarios = rs.status().members.filter(m => m.stateStr === "SECONDARY").map(m => m.name);
secundarios.forEach(host => {
  const conn = new Mongo("mongodb://" + host + "/?directConnection=true&readPreference=secondary");
  const sdb = conn.getDB("farmabajio");
  const hello = sdb.hello();
  print("===== Leyendo en " + host + " (¿es primario?: " + hello.isWritablePrimary + ") =====");
  print("Recetas en este secundario: " + sdb.recetas.countDocuments());
  sdb.recetas.find({}, { _id: 0, folio: 1, "paciente.nombre": 1, sucursal: 1 }).forEach(d => printjson(d));
});
