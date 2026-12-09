let r429 = 0;
let primero = null;

for (let i = 1; i <= 210; i++) {
  const res = await fetch('http://localhost:3000/api/docentes/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'x@x.com', password: 'mala123' }),
  });
  if (res.status === 429) {
    r429++;
    if (primero === null) primero = i;
  }
}

console.log('Primer 429 en la solicitud:', primero);
console.log('Total 429:', r429);