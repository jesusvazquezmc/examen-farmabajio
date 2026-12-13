// Parte III: mostrar qué servidor es PRIMARY y cuáles SECONDARY
const st = rs.status();
print("Replica set: " + st.set + "   (" + new Date().toLocaleTimeString() + ")");
st.members.forEach(m => {
  print("  " + m.name.padEnd(15) + " -> " + m.stateStr.padEnd(28) + " salud: " + (m.health === 1 ? "OK" : "CAÍDO"));
});
