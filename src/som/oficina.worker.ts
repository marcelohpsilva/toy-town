import { fabricar, pacotes, type Pedido } from './oficina';

const eu = self as unknown as { onmessage: (e: MessageEvent<Pedido>) => void; postMessage: (m: unknown, t: Transferable[]) => void };
eu.onmessage = (e) => {
  const pronto = fabricar(e.data);
  eu.postMessage(pronto, pacotes(pronto));
};
