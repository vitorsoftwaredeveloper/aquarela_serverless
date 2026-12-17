export interface IAviso {
  _id: string;
  titulo: string;
  corpo: string;
  autorId: string;
  turmaId?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateAvisoPayload {
  titulo: string;
  corpo: string;
  turmaId?: string | null;
}

export type IUpdateAvisoPayload = Partial<ICreateAvisoPayload>;
