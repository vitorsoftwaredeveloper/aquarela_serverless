import { S3Client } from "@aws-sdk/client-s3";
import { headObject } from "../../src/libs/s3";

jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn(),
  HeadObjectCommand: jest.fn(),
}));
jest.mock("@aws-sdk/s3-request-presigner");

describe("headObject", () => {
  const send = jest.fn();

  beforeEach(() => {
    process.env.FOTOS_BUCKET = "bucket";
    (S3Client as unknown as jest.Mock).mockImplementation(() => ({ send }));
  });

  it("objeto ausente sem permissão de listar (403) conta como não encontrado", async () => {
    send.mockRejectedValue({ $metadata: { httpStatusCode: 403 } });
    await expect(headObject("anexos/x.pdf")).resolves.toBeNull();
  });

  it("outros erros continuam subindo", async () => {
    send.mockRejectedValue({ $metadata: { httpStatusCode: 500 } });
    await expect(headObject("anexos/x.pdf")).rejects.toBeDefined();
  });
});
