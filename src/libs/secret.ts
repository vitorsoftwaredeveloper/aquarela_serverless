import { getSsmParameter } from "./ssm";

export const readSecret = async (envVarName: string): Promise<string> => {
  const value = process.env[envVarName]?.trim();
  if (!value) {
    throw new Error(`${envVarName} não configurado.`);
  }

  return value.startsWith("/") ? getSsmParameter(value) : value;
};
