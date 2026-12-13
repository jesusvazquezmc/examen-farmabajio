// Parte III - 1: crear el replica set rsFarma con 3 servidores
try {
  rs.initiate({
    _id: "rsFarma",
    members: [
      { _id: 0, host: "mongo1:27017" },
      { _id: 1, host: "mongo2:27017" },
      { _id: 2, host: "mongo3:27017" }
    ]
  });
  print("Replica set rsFarma iniciado. Esperando elección del primario...");
} catch (e) {
  print("Aviso: " + e.message);
}
let intentos = 0;
while (!rs.status().members.some(m => m.stateStr === "PRIMARY") && intentos < 60) { sleep(1000); intentos++; }
sleep(2000);
print("\nEstado del replica set:");
rs.status().members.forEach(m => print("  " + m.name.padEnd(15) + " -> " + m.stateStr));
