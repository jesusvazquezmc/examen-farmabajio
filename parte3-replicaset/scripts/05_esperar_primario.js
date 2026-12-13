// Parte III - 3: esperar a que se elija un nuevo primario después de la caída
const caido = process.env.CAIDO || "";
const inicio = Date.now();
print("Servidor apagado: " + caido + ". Esperando nuevo primario...");
let nuevo = null;
while (Date.now() - inicio < 90000) {
  const h = db.hello();
  if (h.primary && h.primary !== caido) { nuevo = h.primary; break; }
  sleep(250);
}
const seg = ((Date.now() - inicio) / 1000).toFixed(2);
if (nuevo) print("NUEVO PRIMARIO: " + nuevo + "  (detectado " + seg + " s después de empezar a esperar)");
else print("No se eligió primario en 90 s");
print("");
rs.status().members.forEach(m => print("  " + m.name.padEnd(15) + " -> " + m.stateStr.padEnd(28) + " salud: " + (m.health === 1 ? "OK" : "CAÍDO")));
