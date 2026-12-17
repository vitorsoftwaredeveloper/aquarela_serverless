export const PLATAFORMAS_DISPOSITIVO = ["android", "ios", "web", "desktop"] as const;
export type PlataformaDispositivo = (typeof PLATAFORMAS_DISPOSITIVO)[number];

export interface IDispositivo {
  _id: string;
  usuarioId: string;
  token: string;
  plataforma: PlataformaDispositivo;
  instalado: boolean;
  ultimoUsoEm: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IRegistrarDispositivoPayload {
  token: string;
  plataforma: PlataformaDispositivo;
  instalado?: boolean;
}
