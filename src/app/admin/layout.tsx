/**
 * Segmento `/admin`. O layout raiz já cuida de tema, sessão e providers —
 * aqui só repassamos, e a metadata de cada rota herda a da empresa.
 */
export default function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return children;
}
