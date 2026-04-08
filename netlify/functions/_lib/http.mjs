export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  }
});

export const error = (message, status = 400) => json({ message }, status);

export const methodNotAllowed = () => error('Método no permitido.', 405);
